// Context management tools for Git-Context-Controller (GCC) pattern
// Provides persistent, cross-session context snapshots

import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

interface ContextSnapshot {
  id: string
  parent?: string
  branch: string
  timestamp: string
  gitRoot: string
  summary: string
  status: {
    inProgress: string[]
    completed: string[]
    blocked: string[]
    modified: string[]
  }
  dependencies?: {
    critical?: string[]
    integrations?: string[]
    hooks?: string[]
  }
  decisions?: Array<{
    decision: string
    rationale: string
    impact?: string
  }>
  knowledge?: {
    patterns?: string[]
    architecture?: string[]
    conventions?: string[]
  }
  nextActions?: string[]
  notes?: string
}

// ─── Git Utilities ───

function getGitRoot(): string {
  try {
    return execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim()
  } catch {
    throw new Error('Not in a git repository. Context snapshots require git.')
  }
}

function getCurrentBranch(): string {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim()
  } catch {
    return 'detached-head'
  }
}

function getSnapshotsDir(branch: string): string {
  const gitRoot = getGitRoot()
  return join(gitRoot, '.claude/snapshots', branch)
}

function ensureSnapshotDir(branch: string): string {
  const dir = getSnapshotsDir(branch)
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  return dir
}

// ─── Snapshot ID Generation ───

function generateSnapshotId(branch: string, summary: string): string {
  const timestamp = new Date().toISOString()
    .slice(0, 19)
    .replace(/[T:]/g, '-')
    .replace(/\./g, '-')

  const shortBranch = branch
    .replace(/[^a-zA-Z0-9-]/g, '-')
    .substring(0, 20)

  const shortDesc = summary
    .toLowerCase()
    .replace(/[^a-zA-Z0-9]/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 20)

  return `${shortBranch}-${shortDesc}-${timestamp}`
}

// ─── Get Parent Snapshot ───

function getParentSnapshot(branch: string): string | undefined {
  const dir = getSnapshotsDir(branch)

  if (!existsSync(dir)) {
    return undefined
  }

  try {
    const files = readdirSync(dir)
      .filter(f => f.endsWith('.json'))
      .sort()
      .reverse() // Most recent first

    if (files.length === 0) return undefined

    // Return ID (filename without .json)
    return files[0].replace('.json', '')
  } catch {
    return undefined
  }
}

// ─── Load All Snapshots for Branch ───

function loadSnapshotsForBranch(branch: string): ContextSnapshot[] {
  const dir = getSnapshotsDir(branch)

  if (!existsSync(dir)) {
    return []
  }

  try {
    const files = readdirSync(dir)
      .filter(f => f.endsWith('.json'))
      .sort()
      .reverse() // Most recent first

    const snapshots: ContextSnapshot[] = []

    for (const file of files) {
      try {
        const content = readFileSync(join(dir, file), 'utf8')
        snapshots.push(JSON.parse(content))
      } catch (err) {
        console.error(`[context] Failed to parse snapshot: ${file}`, err)
      }
    }

    return snapshots
  } catch {
    return []
  }
}

// ─── Tool 1: Create Snapshot ───

export async function createSnapshot(params: {
  summary: string
  status: {
    inProgress: string[]
    completed: string[]
    blocked: string[]
    modified: string[]
  }
  dependencies?: {
    critical?: string[]
    integrations?: string[]
    hooks?: string[]
  }
  decisions?: Array<{
    decision: string
    rationale: string
    impact?: string
  }>
  knowledge?: {
    patterns?: string[]
    architecture?: string[]
    conventions?: string[]
  }
  nextActions?: string[]
  notes?: string
}) {
  const gitRoot = getGitRoot()
  const branch = getCurrentBranch()
  const parent = getParentSnapshot(branch)
  const id = generateSnapshotId(branch, params.summary)

  const snapshot: ContextSnapshot = {
    id,
    parent,
    branch,
    timestamp: new Date().toISOString(),
    gitRoot,
    summary: params.summary,
    status: params.status,
    dependencies: params.dependencies || { critical: [], integrations: [], hooks: [] },
    decisions: params.decisions || [],
    knowledge: params.knowledge || { patterns: [], architecture: [], conventions: [] },
    nextActions: params.nextActions || [],
    notes: params.notes
  }

  // Ensure directory exists
  const dir = ensureSnapshotDir(branch)

  // Write snapshot
  const filePath = join(dir, `${id}.json`)
  writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf8')

  console.error(`[context.create] Snapshot saved: ${id}`)
  console.error(`[context.create] Path: ${filePath}`)

  return {
    id,
    path: filePath,
    branch,
    parent,
    summary: params.summary,
    timestamp: snapshot.timestamp
  }
}

// ─── Tool 2: Read Snapshot ───

export async function readSnapshot(params?: {
  branch?: string
  id?: string
}) {
  const branch = params?.branch || getCurrentBranch()
  const snapshots = loadSnapshotsForBranch(branch)

  if (snapshots.length === 0) {
    throw new Error(`No snapshots found for branch: ${branch}`)
  }

  // Find specific snapshot by ID or return latest
  let snapshot: ContextSnapshot

  if (params?.id) {
    const found = snapshots.find(s => s.id === params.id)
    if (!found) {
      throw new Error(`Snapshot not found: ${params.id} in branch ${branch}`)
    }
    snapshot = found
  } else {
    snapshot = snapshots[0] // Latest (already sorted)
  }

  console.error(`[context.read] Loaded snapshot: ${snapshot.id}`)
  console.error(`[context.read] Branch: ${snapshot.branch}`)
  console.error(`[context.read] Timestamp: ${snapshot.timestamp}`)

  return snapshot
}

// ─── Tool 3: List Snapshots ───

export async function listSnapshots(params?: {
  branch?: string
  limit?: number
}) {
  const branch = params?.branch || getCurrentBranch()
  const snapshots = loadSnapshotsForBranch(branch)

  // Apply limit if specified
  const limited = params?.limit
    ? snapshots.slice(0, params.limit)
    : snapshots

  const summary = limited.map(s => ({
    id: s.id,
    timestamp: s.timestamp,
    summary: s.summary,
    parent: s.parent,
    status: {
      inProgress: s.status.inProgress.length,
      completed: s.status.completed.length,
      blocked: s.status.blocked.length,
      modified: s.status.modified.length
    }
  }))

  console.error(`[context.list] Found ${snapshots.length} snapshots for branch: ${branch}`)
  if (params?.limit) {
    console.error(`[context.list] Returning ${limited.length} (limit: ${params.limit})`)
  }

  return {
    branch,
    total: snapshots.length,
    returned: limited.length,
    snapshots: summary
  }
}

// ─── Tool 4: Summarize Snapshots ───

export async function summarizeSnapshots(params?: {
  branch?: string
  count?: number
  since?: string
}) {
  const branch = params?.branch || getCurrentBranch()
  let snapshots = loadSnapshotsForBranch(branch)

  if (snapshots.length === 0) {
    throw new Error(`No snapshots found for branch: ${branch}`)
  }

  // Filter by count
  if (params?.count) {
    snapshots = snapshots.slice(0, params.count)
  }

  // Filter by date
  if (params?.since) {
    const sinceDate = new Date(params.since)
    snapshots = snapshots.filter(s => new Date(s.timestamp) >= sinceDate)
  }

  // Aggregate data across snapshots
  const allCompleted = new Set<string>()
  const allInProgress = new Set<string>()
  const allBlocked = new Set<string>()
  const allModified = new Set<string>()
  const allDecisions: Array<{ decision: string; rationale: string }> = []
  const allNextActions = new Set<string>()

  snapshots.forEach(snapshot => {
    snapshot.status.completed.forEach(item => allCompleted.add(item))
    snapshot.status.inProgress.forEach(item => allInProgress.add(item))
    snapshot.status.blocked.forEach(item => allBlocked.add(item))
    snapshot.status.modified.forEach(item => allModified.add(item))

    if (snapshot.decisions) {
      allDecisions.push(...snapshot.decisions)
    }

    if (snapshot.nextActions) {
      snapshot.nextActions.forEach(item => allNextActions.add(item))
    }
  })

  // Remove completed items from inProgress (clean up)
  allCompleted.forEach(item => allInProgress.delete(item))

  const summary = {
    branch,
    period: {
      from: snapshots[snapshots.length - 1]?.timestamp,
      to: snapshots[0]?.timestamp
    },
    sessions: snapshots.length,

    // Aggregated status
    completed: Array.from(allCompleted),
    stillInProgress: Array.from(allInProgress),
    blocked: Array.from(allBlocked),
    filesModified: Array.from(allModified),

    // Key decisions made
    decisions: allDecisions,

    // Next actions (deduplicated)
    nextActions: Array.from(allNextActions),

    // Summary text
    summaryText: generateSummaryText({
      completed: Array.from(allCompleted),
      inProgress: Array.from(allInProgress),
      blocked: Array.from(allBlocked),
      decisions: allDecisions,
      sessions: snapshots.length
    })
  }

  console.error(`[context.summarize] Summarized ${snapshots.length} snapshots`)
  console.error(`[context.summarize] Period: ${summary.period.from} → ${summary.period.to}`)
  console.error(`[context.summarize] Completed: ${summary.completed.length} items`)
  console.error(`[context.summarize] In progress: ${summary.stillInProgress.length} items`)

  return summary
}

// ─── Generate Summary Text ───

function generateSummaryText(data: {
  completed: string[]
  inProgress: string[]
  blocked: string[]
  decisions: Array<{ decision: string; rationale: string }>
  sessions: number
}): string {
  const lines: string[] = []

  lines.push(`# Context Summary (${data.sessions} sessions)`)
  lines.push('')

  if (data.completed.length > 0) {
    lines.push('## ✅ Completed')
    data.completed.slice(0, 10).forEach(item => {
      lines.push(`- ${item}`)
    })
    if (data.completed.length > 10) {
      lines.push(`- ... and ${data.completed.length - 10} more`)
    }
    lines.push('')
  }

  if (data.inProgress.length > 0) {
    lines.push('## 🔄 Still In Progress')
    data.inProgress.slice(0, 10).forEach(item => {
      lines.push(`- ${item}`)
    })
    if (data.inProgress.length > 10) {
      lines.push(`- ... and ${data.inProgress.length - 10} more`)
    }
    lines.push('')
  }

  if (data.blocked.length > 0) {
    lines.push('## ⚠️ Blocked')
    data.blocked.forEach(item => {
      lines.push(`- ${item}`)
    })
    lines.push('')
  }

  if (data.decisions.length > 0) {
    lines.push('## 🎯 Key Decisions')
    data.decisions.slice(0, 5).forEach(d => {
      lines.push(`- **${d.decision}**: ${d.rationale}`)
    })
    if (data.decisions.length > 5) {
      lines.push(`- ... and ${data.decisions.length - 5} more decisions`)
    }
    lines.push('')
  }

  return lines.join('\n')
}
