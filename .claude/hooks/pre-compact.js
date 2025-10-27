#!/usr/bin/env node
// .claude/hooks/pre-compact.js
// Git-Context-Controller (GCC) - Context snapshots before compaction

import { contextController } from './context-utils.js'
import { notifyUser } from './notification.js'
import { readFileSync } from 'fs'
import {
  detectCurrentPhase,
  extractCompletedPhases,
  extractPhaseTransitions,
  extractDiscoveryContext,
  extractReconnaissanceContext,
  extractDevelopmentContext,
} from './phase-extractors.js'

// ──────────────────────────────────────────────────────────
// Main Hook Execution
// ──────────────────────────────────────────────────────────

async function main() {
  try {
    // Read input from stdin (Claude Code provides context as JSON)
    let inputData = {}
    try {
      const stdinBuffer = readFileSync(0, 'utf-8') // Read from stdin (fd 0)
      if (stdinBuffer.trim()) {
        inputData = JSON.parse(stdinBuffer)
      }
    } catch (e) {
      console.error('Warning: Could not parse stdin input:', e.message)
    }

    const contextData = inputData.context || inputData || {}
    const compactionReason =
      inputData.compactionReason || inputData.matcher || 'auto'

    console.error('🔄 Pre-compaction triggered:', compactionReason)

    // Extract current session intelligence
    const sessionIntelligence = extractSessionContext(contextData)

    // Auto-generate snapshot summary
    const summary = generateSnapshotSummary(sessionIntelligence)

    // Create the context snapshot (GCC COMMIT)
    const snapshotPath = contextController.createContextSnapshot(
      summary,
      sessionIntelligence
    )

    // Notify user about snapshot creation
    notifyUser(
      '📸 Context Snapshot Created',
      `Session context saved before compaction: ${contextController.getCurrentBranch()}`,
      'normal'
    )

    // Generate handoff context for next session
    const handoffContext = createHandoffContext(sessionIntelligence)

    // Output result as JSON (for Claude Code to process)
    const result = {
      decision: 'approve',
      reason: 'Context snapshot created successfully',
      snapshotPath,
      handoffContext,
      preserveEssentials: extractEssentialContext(sessionIntelligence),
    }

    console.log(JSON.stringify(result))
    process.exit(0)
  } catch (error) {
    console.error('Pre-compact hook error:', error)

    // Fail gracefully - don't block compaction
    const fallback = {
      decision: 'approve',
      reason:
        'Context preservation failed, proceeding with standard compaction',
      error: error.message,
    }

    console.log(JSON.stringify(fallback))
    process.exit(0)
  }
}

// ──────────────────────────────────────────────────────────
// Helper Functions
// ──────────────────────────────────────────────────────────

function extractSessionContext(contextData) {
  // Detect current phase
  const currentPhase = detectCurrentPhase(contextData)
  const completedPhases = extractCompletedPhases(contextData)
  const transitions = extractPhaseTransitions(contextData)

  // Extract universal context (all phases)
  const universalContext = {
    // Current work status
    status: {
      inProgress: extractTasks(contextData, 'in_progress'),
      completed: extractTasks(contextData, 'completed'),
      blocked: extractTasks(contextData, 'blocked'),
      modified: extractModifiedFiles(contextData),
    },

    // System dependencies discovered
    dependencies: {
      critical: extractCriticalDeps(contextData),
      integrations: extractIntegrations(contextData),
      hooks: extractHookFiles(contextData),
    },

    // Decisions and rationale (with phase tracking)
    decisions: extractDecisions(contextData).map((d) => ({
      ...d,
      phase: currentPhase,
      timestamp: new Date().toISOString(),
    })),

    // Knowledge patterns learned
    knowledge: {
      patterns: extractCodePatterns(contextData),
      architecture: extractArchitectureInfo(contextData),
      conventions: extractConventions(contextData),
    },

    // Session metadata
    tools: extractToolsUsed(contextData),
    nextActions: extractNextActions(contextData),
  }

  // Extract phase-specific context (NEW - THE MOST IMPORTANT)
  const phaseContext = extractPhaseSpecificContext(contextData, currentPhase)

  return {
    ...universalContext,
    phase: {
      current: currentPhase,
      completed: completedPhases,
      transitions,
    },
    [currentPhase]: phaseContext,
  }
}

function extractPhaseSpecificContext(contextData, phase) {
  try {
    switch (phase) {
      case 'discovery':
        return extractDiscoveryContext(contextData)
      case 'reconnaissance':
        return extractReconnaissanceContext(contextData)
      case 'development':
        return extractDevelopmentContext(contextData)
      default:
        return {}
    }
  } catch (error) {
    console.error(`Error extracting ${phase} context:`, error.message)
    return {}
  }
}

function generateSnapshotSummary(intelligence) {
  // Auto-generate meaningful summary based on session activity AND phase
  const { status, tools, decisions, phase } = intelligence
  const phaseName = phase?.current || 'unknown'

  // Phase-specific summaries
  if (phaseName === 'reconnaissance' && intelligence.reconnaissance) {
    const recon = intelligence.reconnaissance
    if (recon.filesAnalyzed?.length > 0) {
      return `[Recon] Analyzed ${recon.filesAnalyzed.length} files, ${recon.edgeCases?.length || 0} edge cases found`
    }
  }

  if (phaseName === 'development' && intelligence.development) {
    const dev = intelligence.development
    if (dev.testResults) {
      return `[Dev] ${dev.testResults.passed} tests passing, ${dev.codeChanges.modified.length} files modified`
    }
  }

  if (phaseName === 'discovery' && intelligence.discovery) {
    const disc = intelligence.discovery
    if (disc.jiraTicket) {
      return `[Discovery] ${disc.jiraTicket.key}: ${disc.jiraTicket.summary?.slice(0, 50) || 'Requirements gathering'}`
    }
  }

  // Fallback to universal summaries
  if (status.completed.length > 0) {
    return `[${phaseName}] Completed: ${status.completed.slice(0, 2).join(', ')}`
  }

  if (status.inProgress.length > 0) {
    return `[${phaseName}] Working on: ${status.inProgress[0]}`
  }

  if (decisions.length > 0) {
    return `[${phaseName}] Decisions: ${decisions[0].decision}`
  }

  if (tools.length > 0) {
    return `[${phaseName}] Tools session: ${tools.slice(0, 3).join(', ')}`
  }

  return `[${phaseName}] Session ${new Date().toISOString().split('T')[0]}`
}

function createHandoffContext(intelligence) {
  // Create concise handoff for next session with phase-aware content
  const parts = []
  const phase = intelligence.phase?.current || 'unknown'

  parts.push(`# 🔄 Context Handoff - ${new Date().toISOString().split('T')[0]}`)
  parts.push(`**Phase**: ${phase}`)
  parts.push('')

  // Phase-specific handoff sections
  if (phase === 'reconnaissance' && intelligence.reconnaissance) {
    const recon = intelligence.reconnaissance

    if (recon.filesAnalyzed?.length > 0) {
      parts.push(`## 📁 Files Analyzed (${recon.filesAnalyzed.length})`)
      recon.filesAnalyzed.slice(0, 5).forEach((f) => {
        const metrics = f.loc
          ? ` (${f.loc} LOC, complexity: ${f.complexity || 'N/A'})`
          : ''
        parts.push(`- ${f.path}${metrics}`)
      })
      if (recon.filesAnalyzed.length > 5) {
        parts.push(`- ... and ${recon.filesAnalyzed.length - 5} more`)
      }
      parts.push('')
    }

    if (recon.edgeCases?.length > 0) {
      parts.push(`## ⚠️  Edge Cases Identified (${recon.edgeCases.length})`)
      recon.edgeCases.slice(0, 5).forEach((edge) => {
        const severity =
          edge.severity === 'critical'
            ? '🔴'
            : edge.severity === 'high'
              ? '🟠'
              : '🟡'
        const handled = edge.handled ? '✅' : '❌'
        parts.push(`- ${severity} ${handled} ${edge.scenario}`)
      })
      parts.push('')
    }

    if (recon.techDebt?.length > 0) {
      parts.push(`## 🔧 Tech Debt Found (${recon.techDebt.length})`)
      recon.techDebt.slice(0, 3).forEach((debt) => {
        parts.push(`- **${debt.file || 'General'}**: ${debt.issue}`)
      })
      parts.push('')
    }

    if (recon.scopeEstimation) {
      parts.push('## ⏱️  Scope Estimation')
      if (recon.scopeEstimation.originalEstimate) {
        parts.push(`- Original: ${recon.scopeEstimation.originalEstimate}`)
      }
      if (recon.scopeEstimation.actualEstimate) {
        parts.push(`- Actual: ${recon.scopeEstimation.actualEstimate}`)
      }
      if (
        recon.scopeEstimation.reasons &&
        recon.scopeEstimation.reasons.length > 0
      ) {
        parts.push('- Reasons:')
        recon.scopeEstimation.reasons.forEach((r) => parts.push(`  - ${r}`))
      }
      parts.push('')
    }

    if (recon.branchingStrategy) {
      parts.push('## 🌿 Branching Strategy')
      parts.push(`- **Decision**: ${recon.branchingStrategy.decision}`)
      parts.push(`- **Reason**: ${recon.branchingStrategy.reason}`)
      parts.push('')
    }

    if (recon.risks?.length > 0) {
      parts.push(`## 🚨 Risks (${recon.risks.length})`)
      recon.risks.slice(0, 3).forEach((risk) => {
        parts.push(`- **${risk.risk}**`)
        if (risk.mitigation) {
          parts.push(`  - Mitigation: ${risk.mitigation}`)
        }
      })
      parts.push('')
    }
  }

  if (phase === 'development' && intelligence.development) {
    const dev = intelligence.development

    if (dev.testResults) {
      parts.push('## 🧪 Test Results')
      parts.push(`- ✅ Passed: ${dev.testResults.passed}`)
      parts.push(`- ❌ Failed: ${dev.testResults.failed}`)
      if (dev.testResults.coverage) {
        parts.push(`- Coverage: ${dev.testResults.coverage.lines}%`)
      }
      parts.push('')
    }

    if (dev.codeChanges) {
      if (dev.codeChanges.created.length > 0) {
        parts.push(`## 📝 Created Files (${dev.codeChanges.created.length})`)
        dev.codeChanges.created.slice(0, 5).forEach((f) => parts.push(`- ${f}`))
        parts.push('')
      }

      if (dev.codeChanges.modified.length > 0) {
        parts.push(`## 🔧 Modified Files (${dev.codeChanges.modified.length})`)
        dev.codeChanges.modified
          .slice(0, 5)
          .forEach((f) => parts.push(`- ${f}`))
        parts.push('')
      }
    }

    if (dev.commits?.length > 0) {
      parts.push(`## 💾 Commits (${dev.commits.length})`)
      dev.commits.slice(0, 3).forEach((c) => {
        parts.push(`- ${c.sha ? c.sha.slice(0, 7) : '(pending)'}: ${c.message}`)
      })
      parts.push('')
    }

    if (dev.pullRequest) {
      parts.push('## 🔀 Pull Request')
      parts.push(
        `- #${dev.pullRequest.number}: ${dev.pullRequest.title || 'Draft'}`
      )
      if (dev.pullRequest.url) {
        parts.push(`- URL: ${dev.pullRequest.url}`)
      }
      parts.push('')
    }
  }

  if (phase === 'discovery' && intelligence.discovery) {
    const disc = intelligence.discovery

    if (disc.jiraTicket) {
      parts.push('## 🎫 Jira Ticket')
      parts.push(`- **Key**: ${disc.jiraTicket.key}`)
      if (disc.jiraTicket.summary) {
        parts.push(`- **Summary**: ${disc.jiraTicket.summary}`)
      }
      parts.push(`- **Type**: ${disc.jiraTicket.type}`)
      if (
        disc.jiraTicket.acceptanceCriteria &&
        disc.jiraTicket.acceptanceCriteria.length > 0
      ) {
        parts.push('- **Acceptance Criteria**:')
        disc.jiraTicket.acceptanceCriteria.forEach((ac) =>
          parts.push(`  - ${ac}`)
        )
      }
      parts.push('')
    }

    if (disc.projectContext) {
      parts.push('## 🏗️ Project Context')
      if (disc.projectContext.packageManager) {
        parts.push(`- Package Manager: ${disc.projectContext.packageManager}`)
      }
      if (disc.projectContext.testingFramework) {
        parts.push(`- Testing: ${disc.projectContext.testingFramework}`)
      }
      if (disc.projectContext.hasI18n) {
        parts.push('- i18n: Enabled')
      }
      parts.push('')
    }

    if (disc.missingContext && disc.missingContext.length > 0) {
      parts.push(`## ❓ Questions Asked (${disc.missingContext.length})`)
      disc.missingContext.slice(0, 3).forEach((q) => {
        parts.push(`- **Q**: ${q.question}`)
        if (q.answer) {
          parts.push(`  - **A**: ${q.answer}`)
        }
      })
      parts.push('')
    }

    if (disc.filesRequested && disc.filesRequested.length > 0) {
      parts.push('## 📂 Files Requested')
      disc.filesRequested.forEach((f) => parts.push(`- ${f}`))
      parts.push('')
    }
  }

  // Universal sections (all phases)
  if (intelligence.status.inProgress.length > 0) {
    parts.push('## 📋 In Progress')
    intelligence.status.inProgress.forEach((t) => parts.push(`- [ ] ${t}`))
    parts.push('')
  }

  if (intelligence.status.completed.length > 0) {
    parts.push('## ✅ Recently Completed')
    intelligence.status.completed
      .slice(0, 5)
      .forEach((t) => parts.push(`- [x] ${t}`))
    parts.push('')
  }

  if (intelligence.nextActions.length > 0) {
    parts.push('## 🎯 Next Actions')
    intelligence.nextActions.forEach((a) => parts.push(`- ${a}`))
    parts.push('')
  }

  if (intelligence.decisions.length > 0) {
    parts.push('## 🧠 Key Decisions')
    intelligence.decisions.slice(0, 3).forEach((d) => {
      parts.push(`- **${d.decision}**: ${d.rationale}`)
    })
    parts.push('')
  }

  return parts.join('\n').trim()
}

function extractEssentialContext(intelligence) {
  // Extract only the most critical context to preserve after compaction
  const phase = intelligence.phase?.current || 'unknown'

  const essentials = {
    currentBranch: contextController.getCurrentBranch(),
    phase,
    activeTasks: intelligence.status.inProgress.slice(0, 3),
    criticalDecisions: intelligence.decisions.slice(0, 2),
    nextImmediate: intelligence.nextActions.slice(0, 2),
  }

  // Add phase-specific essentials
  if (phase === 'reconnaissance' && intelligence.reconnaissance) {
    const recon = intelligence.reconnaissance
    essentials.reconEssentials = {
      filesCount: recon.filesAnalyzed?.length || 0,
      edgeCasesCount: recon.edgeCases?.length || 0,
      techDebtCount: recon.techDebt?.length || 0,
      estimatedHours: recon.scopeEstimation?.actualEstimate || null,
      branchStrategy: recon.branchingStrategy?.decision || null,
    }
  }

  if (phase === 'development' && intelligence.development) {
    const dev = intelligence.development
    essentials.devEssentials = {
      testsPassing: dev.testResults?.passed || 0,
      filesModified: dev.codeChanges?.modified.length || 0,
      pullRequestNumber: dev.pullRequest?.number || null,
    }
  }

  if (phase === 'discovery' && intelligence.discovery) {
    const disc = intelligence.discovery
    essentials.discoveryEssentials = {
      jiraKey: disc.jiraTicket?.key || null,
      filesRequested: disc.filesRequested?.length || 0,
    }
  }

  return essentials
}

// ──────────────────────────────────────────────────────────
// Simple Extractors (parse contextData text)
// ──────────────────────────────────────────────────────────

function getContextText(contextData) {
  // Extract text from context data structure
  if (!contextData) return ''

  let text = ''

  // Try to get messages
  if (contextData.messages && Array.isArray(contextData.messages)) {
    text = contextData.messages
      .map((m) => {
        if (typeof m === 'string') return m
        if (m.content) return m.content
        if (m.text) return m.text
        return ''
      })
      .join('\n')
  }

  // Fallback: stringify entire context
  if (!text && contextData) {
    try {
      text = JSON.stringify(contextData)
    } catch {
      text = String(contextData)
    }
  }

  return text
}

function extractTasks(contextData, status) {
  // Look for TodoWrite tool calls if available
  if (contextData.toolCalls && Array.isArray(contextData.toolCalls)) {
    const todoWrites = contextData.toolCalls.filter(
      (t) => t.name === 'TodoWrite' || t.tool === 'TodoWrite'
    )

    if (todoWrites.length > 0) {
      const latest = todoWrites[todoWrites.length - 1]
      const todos = latest.args?.todos || latest.arguments?.todos || []

      return todos
        .filter((todo) => todo.status === status)
        .map((todo) => todo.content || todo.activeForm)
        .filter(Boolean)
    }
  }

  // Fallback: text parsing
  const text = getContextText(contextData)
  const tasks = []

  // Look for checkboxes
  if (status === 'completed') {
    const completed = text.match(/- \[x\] (.+)/gi) || []
    tasks.push(...completed.map((m) => m.replace(/- \[x\]\s*/i, '').trim()))
  }

  if (status === 'in_progress') {
    const inProgress = text.match(/- \[ \] (.+)/gi) || []
    tasks.push(...inProgress.map((m) => m.replace(/- \[ \]\s*/i, '').trim()))
  }

  // Deduplicate and limit
  return [...new Set(tasks)].slice(0, 10)
}

function extractModifiedFiles(contextData) {
  // Look for file operation tool calls
  if (contextData.toolCalls && Array.isArray(contextData.toolCalls)) {
    const fileOps = contextData.toolCalls.filter((t) =>
      ['Edit', 'Write', 'NotebookEdit'].includes(t.name || t.tool)
    )

    const files = fileOps
      .map((op) => {
        const args = op.args || op.arguments || {}
        return args.file_path || args.notebook_path || args.path
      })
      .filter(Boolean)

    return [...new Set(files)]
  }

  // Fallback: look for file paths in text
  const text = getContextText(contextData)
  const filePaths =
    text.match(
      /[a-zA-Z0-9_\-]+\/[a-zA-Z0-9_\-/.]+\.(ts|js|tsx|jsx|json|md)/g
    ) || []

  return [...new Set(filePaths)].slice(0, 20)
}

function extractToolsUsed(contextData) {
  if (contextData.toolCalls && Array.isArray(contextData.toolCalls)) {
    const tools = contextData.toolCalls
      .map((t) => t.name || t.tool)
      .filter(Boolean)

    return [...new Set(tools)]
  }

  return []
}

function extractNextActions(contextData) {
  const text = getContextText(contextData)

  // Look for "Next steps" or "Next actions" sections
  const nextMatch = text.match(
    /(?:next steps?|next actions?|todo|to-?do):?\s*([^\n]+(?:\n-[^\n]+)*)/i
  )

  if (nextMatch) {
    const items = nextMatch[1]
      .split('\n')
      .filter((line) => line.trim())
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean)

    return items.slice(0, 5)
  }

  // Look for bullet points near end of text
  const lastPart = text.slice(-2000)
  const bullets = lastPart.match(/^[-•*]\s+(.+)$/gm) || []

  return bullets.map((b) => b.replace(/^[-•*]\s+/, '').trim()).slice(-5)
}

function extractDecisions(contextData) {
  const text = getContextText(contextData)
  const decisions = []

  // Look for decision patterns
  const patterns = [
    /decided to (.+?)(?:\n|\.)/gi,
    /decision: (.+?)(?:\n|\.)/gi,
    /chose to (.+?)(?:\n|\.)/gi,
    /went with (.+?)(?:\n|\.)/gi,
  ]

  patterns.forEach((pattern) => {
    const matches = [...text.matchAll(pattern)]
    matches.forEach((match) => {
      decisions.push({
        decision: match[1].trim(),
        rationale: 'Mentioned in session',
      })
    })
  })

  return decisions.slice(0, 5)
}

function extractCriticalDeps(contextData) {
  const text = getContextText(contextData)
  const deps = []

  // Look for package/dependency mentions
  const packages =
    text.match(
      /(?:react|typescript|next\.?js|vitest|jest|tailwind|zod|prisma|supabase|node)/gi
    ) || []

  return [...new Set(packages.map((p) => p.toLowerCase()))].slice(0, 5)
}

function extractIntegrations(contextData) {
  const text = getContextText(contextData)
  const integrations = []

  // Look for service mentions
  if (text.match(/jira|atlassian/i)) integrations.push('Jira')
  if (text.match(/github|git/i)) integrations.push('GitHub')
  if (text.match(/figma/i)) integrations.push('Figma')
  if (text.match(/supabase/i)) integrations.push('Supabase')
  if (text.match(/vercel/i)) integrations.push('Vercel')

  return integrations
}

function extractHookFiles(contextData) {
  const text = getContextText(contextData)
  const hookFiles = text.match(/\.claude\/hooks\/[a-zA-Z0-9_\-]+\.js/g) || []

  return [...new Set(hookFiles)]
}

function extractCodePatterns(contextData) {
  const text = getContextText(contextData)
  const patterns = []

  if (text.match(/tdd|test.driven.development/i)) patterns.push('TDD')
  if (text.match(/kiss|keep.it.simple/i)) patterns.push('KISS')
  if (text.match(/yagni/i)) patterns.push('YAGNI')
  if (text.match(/dry|don't.repeat/i)) patterns.push('DRY')

  return patterns
}

function extractArchitectureInfo(contextData) {
  const text = getContextText(contextData)
  const architecture = []

  if (text.match(/feature.branch/i)) architecture.push('Feature branches')
  if (text.match(/main.*develop/i)) architecture.push('main → develop flow')
  if (text.match(/worktree/i)) architecture.push('Git worktrees')
  if (text.match(/monorepo/i)) architecture.push('Monorepo')

  return architecture
}

function extractConventions(contextData) {
  const text = getContextText(contextData)
  const conventions = []

  if (text.match(/conventional.commit/i))
    conventions.push('Conventional commits')
  if (text.match(/eslint/i)) conventions.push('ESLint')
  if (text.match(/prettier/i)) conventions.push('Prettier')
  if (text.match(/typescript/i)) conventions.push('TypeScript strict mode')

  return conventions
}

// ──────────────────────────────────────────────────────────
// Execute main function
// ──────────────────────────────────────────────────────────

main().catch((err) => {
  console.error('Fatal error:', err)
  process.exit(1)
})
