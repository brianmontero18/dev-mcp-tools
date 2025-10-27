import simpleGit from 'simple-git'
import kleur from 'kleur'
import { AureaConfig } from '../config'
import { branchName } from '../utils/naming'
import {
  assertNotProtectedBranch,
  ensureEnglish,
  forbidAIMentions,
} from '../utils/guardrails'

const git = simpleGit()

// ───── Cache ─────
let repoRootInitialized = false

async function ensureRepoRoot() {
  if (repoRootInitialized) return
  const root = await git.revparse(['--show-toplevel']).catch(() => null)
  if (!root) throw new Error('Not a git repository')
  git.cwd({ path: root, root: true })
  repoRootInitialized = true
}

// ───── Public API ─────
export async function createBranch(args: {
  cfg: AureaConfig
  type: 'feature' | 'hotfix'
  ticket: string
  title: string
  from_branch?: string
  dryRun: boolean
  check_duplicates?: boolean
}) {
  const {
    cfg,
    type,
    ticket,
    title,
    from_branch,
    dryRun,
    check_duplicates = true,
  } = args
  const base =
    from_branch || (type === 'hotfix' ? cfg.hotfixBase : cfg.defaultBase)
  const name = branchName(cfg, type, ticket, title)

  console.error(kleur.gray(`[git.create_branch] Creating ${name} from ${base}`))

  await ensureRepoRoot()

  if (dryRun) {
    console.error(kleur.gray(`[git.create_branch] Dry run - no changes`))
    return {
      branch: name,
      base,
      commands: [
        `git fetch origin ${base}`,
        `git checkout ${base} || git checkout -b ${base} origin/${base}`,
        `git pull --ff-only`,
        `git checkout -b ${name}`,
      ],
    }
  }

  const status = await git.status()
  if (status.files.length) {
    throw new Error('Working tree not clean. Commit or stash changes first.')
  }

  const branchList = await git.branchLocal()
  if (branchList.all.includes(name)) {
    throw new Error(
      `Branch ${name} already exists. Delete it or use different title.`
    )
  }

  if (check_duplicates) {
    const pattern = new RegExp(
      `${type}/${ticket.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-`
    )
    const duplicates = branchList.all.filter((b) => pattern.test(b))
    if (duplicates.length > 0) {
      console.error(
        kleur.yellow(
          `[git.create_branch] Existing branches for ${ticket}:\n  ${duplicates.join('\n  ')}`
        )
      )
      throw new Error(
        `Branch for ${ticket} already exists: ${duplicates.join(', ')}`
      )
    }
  }

  // Ensure base exists locally
  const baseExists = await git
    .revparse(['--verify', base])
    .then(() => true)
    .catch(() => false)
  if (!baseExists) {
    await git.fetch('origin', base)
    await git.checkout(['-b', base, `origin/${base}`])
  }

  // Update base to latest
  try {
    await git.raw(['pull', '--ff-only', 'origin', base])
    console.error(kleur.gray(`[git.create_branch] Updated ${base}`))
  } catch (e: unknown) {
    const err = e as Error
    if (
      err.message.includes('Already up to date') ||
      err.message.includes('already up-to-date')
    ) {
      console.error(kleur.gray(`[git.create_branch] ${base} up to date`))
    } else if (err.message.includes('divergent')) {
      throw new Error(
        `Local ${base} diverged from origin. Run 'git pull --rebase' manually.`
      )
    } else {
      throw new Error(`Failed to pull ${base}: ${err.message}`)
    }
  }

  await git.checkoutLocalBranch(name)
  console.error(kleur.green(`[git.create_branch] ✓ Created ${name}`))
  return { branch: name, base }
}

export async function reviewChanges({ branch }: { branch?: string }) {
  console.error(
    kleur.gray(`[git.review_changes] Reviewing ${branch || 'current branch'}`)
  )
  await ensureRepoRoot()
  if (branch) await git.checkout(branch)

  const status = await git.status()
  const stat = await git.raw(['diff', '--stat'])
  const files = await git.raw(['diff', '--name-only'])
  const list = files.split('\n').filter(Boolean)

  const hotspots: string[] = []
  if (list.some((f) => /package\.json$/.test(f)))
    hotspots.push('package.json changed')
  if (list.some((f) => /\.env(\.|$)/.test(f)))
    hotspots.push('env files changed')
  if (list.some((f) => /(migrations?|schema)\//.test(f)))
    hotspots.push('migrations/schema changed')
  if (status.ahead || status.behind)
    hotspots.push(
      `branch ${status.ahead} ahead / ${status.behind} behind upstream`
    )

  console.error(
    kleur.green(
      `[git.review_changes] ✓ ${list.length} files, ${hotspots.length} hotspots`
    )
  )
  return {
    summary: stat,
    files: list,
    hotspots,
    status: {
      ahead: status.ahead,
      behind: status.behind,
      files: status.files.length,
    },
  }
}

export async function commit({
  ticket,
  message,
  scope,
  allow_empty,
}: {
  cfg: AureaConfig
  ticket: string
  message: string
  scope?: string
  allow_empty?: boolean
}) {
  console.error(kleur.gray(`[git.commit] Creating commit for ${ticket}`))
  ensureEnglish(message)
  forbidAIMentions(message)

  const type = inferType(message)
  const scopeStr = scope ? `(${scope})` : ''
  const commitMsg = `${type}${scopeStr}: ${message} [${ticket}]`

  await git.add('.')
  const opts: Record<string, null> = {}
  if (allow_empty) opts['--allow-empty'] = null
  await git.commit(commitMsg, undefined, opts)

  console.error(kleur.green(`[git.commit] ✓ ${commitMsg}`))
  return { commit: commitMsg }
}

export async function push({
  cfg,
  branch,
  override,
  dryRun,
}: {
  cfg: AureaConfig
  branch?: string
  override: boolean
  dryRun?: boolean
}) {
  console.error(kleur.gray(`[git.push] Pushing ${branch || 'current branch'}`))
  await ensureRepoRoot()

  const current = branch || (await git.revparse(['--abbrev-ref', 'HEAD']))
  assertNotProtectedBranch(cfg, current, override)

  if (dryRun) {
    const status = await git.status()
    console.error(kleur.gray(`[git.push] Dry run - no changes`))
    return {
      branch: current,
      commits_to_push: status.ahead,
      would_create_upstream: !(await git
        .raw(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'])
        .then(() => true)
        .catch(() => false)),
      command: `git push -u origin ${current}`,
    }
  }

  const hasUpstream = await git
    .raw(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'])
    .then(() => true)
    .catch(() => false)

  if (!hasUpstream) {
    console.error(kleur.gray(`[git.push] Creating upstream for ${current}`))
    await git.push(['-u', 'origin', current])
  } else {
    await git.push('origin', current)
  }

  const status = await git.status()
  console.error(kleur.green(`[git.push] ✓ Pushed ${current}`))
  return {
    pushed: current,
    upstream: hasUpstream ? 'exists' : 'created',
    commits_ahead: status.ahead,
  }
}

// ───── Helpers ─────
function inferType(msg: string): 'feat' | 'fix' | 'chore' {
  const lower = msg.toLowerCase()
  if (/\b(fix|bug|hotfix)\b/.test(lower)) return 'fix'
  if (/\b(feat|feature|add|implement)\b/.test(lower)) return 'feat'
  return 'chore'
}
