// .claude/hooks/context-utils.js
// Git-Context-Controller (GCC) utilities for worktree-aware context management

import { execSync } from 'child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'

export class ContextController {
  constructor() {
    this.gitRoot = this.getGitRoot()
    this.claudeDir = join(this.gitRoot, '.claude')
    this.snapshotsDir = join(this.claudeDir, 'snapshots')
  }

  getGitRoot() {
    try {
      return execSync('git rev-parse --show-toplevel', {
        encoding: 'utf8',
      }).trim()
    } catch (error) {
      console.warn('Not in git repository, using current directory')
      return process.cwd()
    }
  }

  getCurrentBranch() {
    try {
      return execSync('git rev-parse --abbrev-ref HEAD', {
        encoding: 'utf8',
      }).trim()
    } catch (error) {
      // Check if we're in a repo with no commits yet
      try {
        const status = execSync('git status', {
          encoding: 'utf8',
          stdio: ['pipe', 'pipe', 'pipe'],
        })

        if (
          status.includes('No commits yet') ||
          status.includes('Initial commit')
        ) {
          return 'develop' // Default branch for new repo
        }

        if (status.includes('HEAD detached')) {
          return 'detached-head'
        }
      } catch {
        // git status failed, not a git repo
      }

      return 'detached-head' // Fallback
    }
  }

  getParentSnapshot(branch) {
    const branchDir = join(this.snapshotsDir, branch)
    if (!existsSync(branchDir)) return null

    try {
      // Get latest snapshot by timestamp
      const snapshots = execSync(
        `ls -t "${branchDir}"/*.json 2>/dev/null || true`,
        { encoding: 'utf8' }
      )
        .split('\n')
        .filter((f) => f.trim())
        .map((f) => f.trim())

      return snapshots.length > 0 ? snapshots[0].replace('.json', '') : null
    } catch {
      return null
    }
  }

  generateSnapshotId(branch, description = '') {
    const timestamp = new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[T:]/g, '-')
    const shortBranch = branch.replace(/[^a-zA-Z0-9-]/g, '-').substring(0, 20)
    const shortDesc = description
      .toLowerCase()
      .replace(/[^a-zA-Z0-9]/g, '-')
      .substring(0, 15)

    return shortDesc
      ? `${shortBranch}-${shortDesc}-${timestamp}`
      : `${shortBranch}-${timestamp}`
  }

  ensureSnapshotDir(branch) {
    const branchDir = join(this.snapshotsDir, branch)
    if (!existsSync(branchDir)) {
      mkdirSync(branchDir, { recursive: true })
    }
    return branchDir
  }

  saveSnapshot(snapshot) {
    const branchDir = this.ensureSnapshotDir(snapshot.branch)
    const filePath = join(branchDir, `${snapshot.id}.json`)

    writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf8')
    console.error(`📸 Context snapshot saved: ${snapshot.id}`) // Use stderr to not contaminate JSON output
    return filePath
  }

  loadSnapshot(snapshotId, branch) {
    const filePath = join(this.snapshotsDir, branch, `${snapshotId}.json`)

    if (!existsSync(filePath)) {
      throw new Error(`Snapshot not found: ${snapshotId} in branch ${branch}`)
    }

    return JSON.parse(readFileSync(filePath, 'utf8'))
  }

  listSnapshots(branch = null) {
    const targetBranch = branch || this.getCurrentBranch()
    const branchDir = join(this.snapshotsDir, targetBranch)

    if (!existsSync(branchDir)) {
      return []
    }

    try {
      return execSync(`ls -t "${branchDir}"/*.json 2>/dev/null || true`, {
        encoding: 'utf8',
      })
        .split('\n')
        .filter((f) => f.trim())
        .map((f) => {
          const id = f.trim().replace('.json', '').split('/').pop()
          return { id, path: f.trim() }
        })
    } catch {
      return []
    }
  }

  createContextSnapshot(summary, additionalData = {}) {
    const branch = this.getCurrentBranch()
    const parent = this.getParentSnapshot(branch)
    const id = this.generateSnapshotId(branch, summary)

    const snapshot = {
      id,
      parent,
      branch,
      timestamp: new Date().toISOString(),
      gitRoot: this.gitRoot,
      summary,

      // Core context data
      status: additionalData.status || {
        inProgress: [],
        completed: [],
        blocked: [],
        modified: [],
      },

      dependencies: additionalData.dependencies || {
        critical: [],
        integrations: [],
        hooks: [],
      },

      decisions: additionalData.decisions || [],

      knowledge: additionalData.knowledge || {
        patterns: [],
        architecture: [],
        conventions: [],
      },

      // Additional context
      ...additionalData,
    }

    return this.saveSnapshot(snapshot)
  }
}

// Singleton instance
export const contextController = new ContextController()
