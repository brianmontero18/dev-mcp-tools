import { request } from 'undici'
import kleur from 'kleur'

// ───── Types ─────
type GetTicketArgs = { ticket: string }
type CreateTicketArgs = {
  title: string
  description?: string
  type?: 'Task' | 'Bug' | 'Story'
  project?: string
}
type TransitionTicketArgs = { ticket: string; status: string }
type EnsureTicketArgs = { ticket?: string; create_if_missing?: boolean }

interface JiraIssue {
  key: string
  fields: {
    summary: string
    status: { name: string }
    description?: string
    assignee?: { displayName: string }
    issuetype: { name: string }
  }
}

interface JiraTransition {
  id: string
  name: string
  to: { name: string }
}

// ───── Cache ─────
let cachedCreds:
  | { host: string; auth: string; email: string }
  | null
  | undefined = undefined

function getJiraCreds() {
  if (cachedCreds !== undefined) {
    if (cachedCreds === null) throw new Error('JIRA credentials not set')
    return cachedCreds
  }

  const host = process.env.JIRA_HOST
  const email = process.env.JIRA_EMAIL
  const token = process.env.JIRA_API_TOKEN

  if (!host || !email || !token) {
    cachedCreds = null
    throw new Error(
      'JIRA credentials not set (JIRA_HOST, JIRA_EMAIL, JIRA_API_TOKEN)'
    )
  }

  cachedCreds = {
    host,
    email,
    auth: `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`,
  }
  return cachedCreds
}

async function jiraRequest<T>(
  path: string,
  method: 'GET' | 'POST' = 'GET',
  body?: object
): Promise<T> {
  const { host, auth } = getJiraCreds()
  const url = `${host}/rest/api/3${path}`

  try {
    const res = await request(url, {
      method,
      headers: {
        Authorization: auth,
        Accept: 'application/json',
        ...(body && { 'Content-Type': 'application/json' }),
      },
      ...(body && { body: JSON.stringify(body) }),
      headersTimeout: 15000,
      bodyTimeout: 15000,
    })

    const data = (await res.body.json()) as T | { errorMessages?: string[] }

    if ((res.statusCode || 0) >= 300) {
      const err = data as { errorMessages?: string[] }
      const msg = err.errorMessages?.join(', ') || JSON.stringify(data)
      throw new Error(`Jira API error ${res.statusCode}: ${msg}`)
    }

    return data as T
  } catch (e: unknown) {
    const err = e as Error
    // Network errors más claros
    if (err.message.includes('timeout')) {
      throw new Error(`Jira timeout on ${method} ${path}`)
    }
    if (
      err.message.includes('ECONNREFUSED') ||
      err.message.includes('ENOTFOUND')
    ) {
      throw new Error(`Cannot connect to Jira at ${host}`)
    }
    throw err
  }
}

// ───── Public API ─────
export async function getTicket({ ticket }: GetTicketArgs) {
  console.error(kleur.gray(`[jira.get_ticket] Fetching ${ticket}`))

  try {
    const data = await jiraRequest<JiraIssue>(`/issue/${ticket}`)
    console.error(
      kleur.green(`[jira.get_ticket] ✓ ${ticket}: ${data.fields.summary}`)
    )
    return {
      key: data.key,
      summary: data.fields.summary,
      status: data.fields.status.name,
      type: data.fields.issuetype.name,
      assignee: data.fields.assignee?.displayName || null,
      description: data.fields.description || null,
    }
  } catch (e: unknown) {
    const err = e as Error
    if (err.message.includes('404')) {
      throw new Error(`Ticket ${ticket} not found in Jira`)
    }
    throw new Error(`Failed to fetch ticket: ${err.message}`)
  }
}

export async function createTicket({
  title,
  description,
  type = 'Task',
  project = 'NT',
}: CreateTicketArgs) {
  console.error(kleur.gray(`[jira.create_ticket] Creating: ${title}`))

  const data = await jiraRequest<{ key: string; self: string }>(
    '/issue',
    'POST',
    {
      fields: {
        project: { key: project },
        summary: title,
        description: description || title,
        issuetype: { name: type },
      },
    }
  )

  const { host } = getJiraCreds()
  console.error(kleur.green(`[jira.create_ticket] ✓ Created ${data.key}`))
  return { key: data.key, url: `${host}/browse/${data.key}` }
}

export async function transitionTicket({
  ticket,
  status,
}: TransitionTicketArgs) {
  console.error(kleur.gray(`[jira.transition] Moving ${ticket} to ${status}`))

  // Get available transitions
  const { transitions } = await jiraRequest<{ transitions: JiraTransition[] }>(
    `/issue/${ticket}/transitions`
  )

  const transition = transitions.find(
    (t) =>
      t.to.name.toLowerCase() === status.toLowerCase() ||
      t.name.toLowerCase() === status.toLowerCase()
  )

  if (!transition) {
    const available = transitions.map((t) => t.to.name).join(', ')
    throw new Error(
      `Status "${status}" not available for ${ticket}. Available: ${available}`
    )
  }

  await jiraRequest(`/issue/${ticket}/transitions`, 'POST', {
    transition: { id: transition.id },
  })

  console.error(kleur.green(`[jira.transition] ✓ ${ticket} → ${status}`))
  return { ticket, status, transitionId: transition.id }
}

export async function ensureTicket({
  ticket,
  create_if_missing,
}: EnsureTicketArgs) {
  console.error(
    kleur.gray(`[jira.ensure_ticket] Checking ${ticket || 'auto-create'}`)
  )

  if (ticket) {
    try {
      const data = await getTicket({ ticket })
      return { exists: true, key: data.key, summary: data.summary }
    } catch (e: unknown) {
      const err = e as Error
      if (!err.message.includes('not found')) throw err
      if (!create_if_missing) throw err
    }
  }

  if (!create_if_missing) {
    throw new Error('No ticket provided and create_if_missing=false')
  }

  const project = ticket?.split('-')[0] || 'NT'
  const { key } = await createTicket({
    title: 'Auto-created from MCP',
    project,
    type: 'Task',
  })

  return { created: true, key }
}
