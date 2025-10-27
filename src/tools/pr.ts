import { AureaConfig } from '../config'
import { forbidAIMentions } from '../utils/guardrails'
import { request } from 'undici'
import { execa } from 'execa'
import kleur from 'kleur'

// ───── Types ─────
interface GitHubPRResponse {
  html_url: string
  number: number
  state: string
  draft: boolean
}

interface GitHubErrorResponse {
  message: string
  documentation_url?: string
  errors?: Array<{ message: string }>
}

// ───── Cache ─────
let cachedOwnerRepo: { owner: string; repo: string } | null = null

// ───── Utils ─────
function parseOwnerRepo(remoteUrl: string) {
  const ssh = remoteUrl.match(/^git@[^:]+:([^/]+)\/(.+?)(\.git)?$/)
  if (ssh) return { owner: ssh[1], repo: ssh[2].replace(/\.git$/, '') }
  const https = remoteUrl.match(/^https?:\/\/[^/]+\/([^/]+)\/(.+?)(\.git)?$/)
  if (https) return { owner: https[1], repo: https[2].replace(/\.git$/, '') }
  throw new Error('Cannot parse origin remote URL')
}

async function getOwnerRepo() {
  if (cachedOwnerRepo) return cachedOwnerRepo

  const owner = process.env.GH_OWNER
  const repo = process.env.GH_REPO
  if (owner && repo) {
    cachedOwnerRepo = { owner, repo }
    return cachedOwnerRepo
  }

  const { stdout } = await execa('git', ['remote', 'get-url', 'origin'])
  cachedOwnerRepo = parseOwnerRepo(stdout.trim())
  console.error(
    kleur.gray(
      `[pr] Auto-detected: ${cachedOwnerRepo.owner}/${cachedOwnerRepo.repo}`
    )
  )
  return cachedOwnerRepo
}

async function getCurrentBranch() {
  const { stdout } = await execa('git', ['rev-parse', '--abbrev-ref', 'HEAD'])
  return stdout.trim()
}

// ───── Public API ─────
export function compose({
  cfg,
  type,
  ticket,
  title,
  summary,
  risks,
  checklist,
}: {
  cfg: AureaConfig
  type: 'feature' | 'hotfix'
  ticket: string
  title: string
  summary: string
  risks?: string
  checklist?: string[]
}) {
  const prTitle = `[${ticket}] ${title}`
  if (prTitle.length > 72) {
    throw new Error(
      `PR title too long (${prTitle.length}/72 chars). Shorten the title.`
    )
  }

  forbidAIMentions(summary)
  forbidAIMentions(title)

  const body = [
    `### Summary`,
    summary,
    '',
    `### Linked Ticket`,
    ticket,
    '',
    `### Risks & Rollback`,
    risks || 'Low/Medium. Provide rollback steps if needed.',
    '',
    `### Checklist`,
    ...(checklist?.map((i) => `- [ ] ${i}`) || [
      '- [ ] Tests updated',
      '- [ ] Docs updated',
      '- [ ] No secrets committed',
    ]),
  ].join('\n')

  const base = type === 'hotfix' ? 'main' : cfg.defaultBase
  console.error(kleur.green(`[pr.compose] ✓ ${prTitle}`))
  return { title: prTitle, body, base }
}

export async function createPR({
  cfg,
  base,
  head,
  title,
  body,
  draft,
}: {
  cfg: AureaConfig
  base?: string
  head?: string
  title: string
  body: string
  draft?: boolean
}) {
  console.error(kleur.gray(`[pr.create] Creating PR: ${title}`))

  const token = process.env.GITHUB_TOKEN
  if (!token) throw new Error('GITHUB_TOKEN not set')

  const detectedHead = head || (await getCurrentBranch())

  // Verify upstream exists before creating PR
  try {
    await execa('git', ['rev-parse', '--abbrev-ref', '@{u}'])
  } catch {
    throw new Error(
      `Branch ${detectedHead} has no upstream. Call aurea.git.push first.`
    )
  }

  const { owner, repo } = await getOwnerRepo()
  const url = `https://api.github.com/repos/${owner}/${repo}/pulls`

  const res = await request(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'aurea-orchestrator-mcp',
    },
    body: JSON.stringify({
      title,
      head: detectedHead,
      base: base || cfg.defaultBase,
      body,
      draft: draft ?? cfg.pr.defaultDraft,
    }),
    headersTimeout: 15000,
    bodyTimeout: 30000,
  })

  const data = (await res.body.json()) as GitHubPRResponse | GitHubErrorResponse

  if ((res.statusCode || 0) >= 300) {
    const err = data as GitHubErrorResponse
    throw new Error(`GitHub API error: ${res.statusCode} - ${err.message}`)
  }

  const pr = data as GitHubPRResponse
  const remaining = res.headers['x-ratelimit-remaining'] as string
  console.error(kleur.green(`[pr.create] ✓ PR #${pr.number}: ${pr.html_url}`))
  if (remaining) {
    console.error(kleur.gray(`[pr.create] Rate limit: ${remaining} remaining`))
  }

  return { url: pr.html_url, number: pr.number, owner, repo }
}
