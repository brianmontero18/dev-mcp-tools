#!/usr/bin/env node
// .claude/hooks/phase-extractors.js
// Phase-specific context extractors for enriched snapshots

// ══════════════════════════════════════════════════════════════════════════════
// PHASE DETECTION
// ══════════════════════════════════════════════════════════════════════════════

export function detectCurrentPhase(contextData) {
  const text = getContextText(contextData)
  const toolCalls = contextData.toolCalls || []

  // Check for MCP tool usage patterns
  const hasReconTools = toolCalls.some(
    (t) =>
      t.name?.startsWith('aurea.recon') || t.tool?.startsWith('aurea.recon')
  )
  const hasJiraTools = toolCalls.some(
    (t) => t.name?.startsWith('aurea.jira') || t.tool?.startsWith('aurea.jira')
  )
  const hasGitTools = toolCalls.some(
    (t) =>
      (t.name?.startsWith('aurea.git') || t.tool?.startsWith('aurea.git')) &&
      (t.name?.includes('commit') ||
        t.tool?.includes('commit') ||
        t.name?.includes('push') ||
        t.tool?.includes('push'))
  )

  // Priority 1: Check tool usage
  if (hasReconTools) {
    return 'reconnaissance'
  }

  if (hasGitTools) {
    return 'development'
  }

  if (hasJiraTools) {
    return 'discovery'
  }

  // Priority 2: Check text patterns
  if (
    text.match(
      /reconnaissance|edge cases?|tech debt|code metrics?|analyze.*files?|complexity/i
    )
  ) {
    return 'reconnaissance'
  }

  if (
    text.match(
      /tdd|test.*first|write.*test|pull request|commit|refactor|implementation/i
    )
  ) {
    return 'development'
  }

  if (
    text.match(
      /jira|discovery|requirements?|acceptance criteria|user story|epic/i
    )
  ) {
    return 'discovery'
  }

  // Fallback: Try to detect from file operations
  const fileOps = toolCalls.filter((t) =>
    ['Edit', 'Write', 'NotebookEdit'].includes(t.name || t.tool)
  )

  if (fileOps.length > 3) {
    return 'development' // Multiple file edits = likely development
  }

  if (fileOps.length > 0) {
    return 'reconnaissance' // Some analysis happening
  }

  return 'discovery' // Default to discovery if unclear
}

export function extractCompletedPhases(contextData) {
  const text = getContextText(contextData)
  const completed = []

  // Check for phase completion markers
  if (
    text.match(/discovery.*complete|completed discovery|finish.*discovery/i)
  ) {
    completed.push('discovery')
  }

  if (
    text.match(
      /reconnaissance.*complete|completed reconnaissance|finish.*reconnaissance|analysis.*complete/i
    )
  ) {
    completed.push('reconnaissance')
  }

  if (
    text.match(
      /development.*complete|completed development|finish.*development|pr.*created|pull request.*created/i
    )
  ) {
    completed.push('development')
  }

  return completed
}

export function extractPhaseTransitions(contextData) {
  const text = getContextText(contextData)
  const transitions = []

  // Look for explicit phase transition markers
  const transitionPatterns = [
    {
      pattern:
        /moving to reconnaissance|proceed.*reconnaissance|start.*reconnaissance/i,
      from: 'discovery',
      to: 'reconnaissance',
    },
    {
      pattern:
        /moving to development|proceed.*development|start.*development|begin.*implementation/i,
      from: 'reconnaissance',
      to: 'development',
    },
    {
      pattern: /moving to review|proceed.*review|ready for review|pr.*ready/i,
      from: 'development',
      to: 'review',
    },
  ]

  for (const { pattern, from, to } of transitionPatterns) {
    if (text.match(pattern)) {
      transitions.push({
        from,
        to,
        timestamp: new Date().toISOString(),
        reason: 'Phase transition detected in conversation',
      })
    }
  }

  return transitions
}

// ══════════════════════════════════════════════════════════════════════════════
// DISCOVERY PHASE EXTRACTORS
// ══════════════════════════════════════════════════════════════════════════════

export function extractDiscoveryContext(contextData) {
  return {
    jiraTicket: extractJiraTicket(contextData),
    contextHistory: extractContextHistory(contextData),
    projectContext: extractProjectContext(contextData),
    missingContext: extractMissingContext(contextData),
    filesRequested: extractFilesRequested(contextData),
  }
}

function extractJiraTicket(contextData) {
  const text = getContextText(contextData)

  // Look for Jira ticket key patterns (e.g., NAU-123, PROJ-456)
  const keyMatch = text.match(/\b([A-Z]{2,10}-\d{1,6})\b/)
  if (!keyMatch) return null

  const key = keyMatch[1]

  // Try to extract summary
  const summaryMatch = text.match(
    new RegExp(`${key}[:\\s-]+([^\\n]{10,100})`, 'i')
  )
  const summary = summaryMatch ? summaryMatch[1].trim() : null

  // Try to extract acceptance criteria
  const acMatches = text.match(
    /(?:AC|acceptance criteria)[:\s]*([\s\S]{0,500}?)(?:\n\n|##)/i
  )
  const acceptanceCriteria = acMatches
    ? acMatches[1]
        .split(/\n/)
        .filter((line) => line.trim().match(/^[-•*]\s/))
        .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    : []

  // Try to detect type
  let type = 'story'
  if (text.match(/\b(bug|defect|issue)\b/i)) type = 'bug'
  if (text.match(/\b(epic)\b/i)) type = 'epic'
  if (text.match(/\b(hotfix)\b/i)) type = 'hotfix'
  if (text.match(/\b(task|chore)\b/i)) type = 'task'

  return {
    key,
    summary,
    type,
    acceptanceCriteria:
      acceptanceCriteria.length > 0 ? acceptanceCriteria : undefined,
  }
}

function extractContextHistory(contextData) {
  const text = getContextText(contextData)
  const toolCalls = contextData.toolCalls || []

  // Check if context tools were used
  const snapshotTools = toolCalls.filter(
    (t) =>
      t.name?.includes('context') ||
      t.tool?.includes('context') ||
      t.name?.includes('snapshot') ||
      t.tool?.includes('snapshot')
  )

  if (snapshotTools.length === 0) return null

  // Check for restoration
  const restored = text.match(/restor.*snapshot|load.*snapshot|continu.*from/i)
    ? true
    : false

  return {
    snapshotsFound: snapshotTools.length,
    restored,
    restoreSource: restored ? 'previous-session' : undefined,
  }
}

function extractProjectContext(contextData) {
  const text = getContextText(contextData)

  const context = {}

  // Package manager
  if (text.match(/\bnpm\b/i)) context.packageManager = 'npm'
  if (text.match(/\byarn\b/i)) context.packageManager = 'yarn'
  if (text.match(/\bpnpm\b/i)) context.packageManager = 'pnpm'

  // React version
  const reactMatch = text.match(/react[:\s]+([0-9.]+)/i)
  if (reactMatch) context.reactVersion = reactMatch[1]

  // i18n
  context.hasI18n = text.match(/i18n|internationalization|translation/i)
    ? true
    : false
  const i18nMatch = text.match(/i18n.*namespace[:\s]+["']([^"']+)["']/i)
  if (i18nMatch) context.i18nNamespace = i18nMatch[1]

  // Testing framework
  if (text.match(/\bvitest\b/i)) context.testingFramework = 'vitest'
  if (text.match(/\bjest\b/i)) context.testingFramework = 'jest'
  if (text.match(/\bmocha\b/i)) context.testingFramework = 'mocha'

  // Mock patterns
  const mockPatterns = []
  if (text.match(/\bmsw\b|mock service worker/i)) mockPatterns.push('MSW')
  if (text.match(/\bfactor(?:y|ies)\b/i)) mockPatterns.push('factories')
  if (text.match(/\bmock\s+data\b/i)) mockPatterns.push('mock-data')
  if (mockPatterns.length > 0) context.mockPatterns = mockPatterns

  return Object.keys(context).length > 0 ? context : null
}

function extractMissingContext(contextData) {
  const text = getContextText(contextData)
  const questions = []

  // Look for question patterns
  const questionMatches = text.matchAll(/\?([^\n?]{10,200})\?/g)
  for (const match of questionMatches) {
    const questionContext = match[1].trim()
    if (
      questionContext.match(/\b(do we|does it|is there|should we|can we)\b/i)
    ) {
      questions.push({
        question: questionContext,
        answer: null,
        timestamp: new Date().toISOString(),
      })
    }
  }

  // Look for explicit "Need to know" or "Missing context" sections
  const missingMatch = text.match(
    /(?:need to know|missing context|questions?)[:\s]*([\s\S]{0,500}?)(?:\n\n|##)/i
  )
  if (missingMatch) {
    const items = missingMatch[1]
      .split(/\n/)
      .filter((line) => line.trim().match(/^[-•*?]\s/))
      .map((line) => line.replace(/^[-•*?]\s*/, '').trim())

    for (const item of items) {
      questions.push({
        question: item,
        answer: null,
        timestamp: new Date().toISOString(),
      })
    }
  }

  return questions.length > 0 ? questions : null
}

function extractFilesRequested(contextData) {
  const text = getContextText(contextData)

  // Look for file request patterns
  const patterns = [
    /please provide.*files?[:\s]*([\s\S]{0,300}?)(?:\n\n|##)/i,
    /need.*following files?[:\s]*([\s\S]{0,300}?)(?:\n\n|##)/i,
    /demand.*files?[:\s]*([\s\S]{0,300}?)(?:\n\n|##)/i,
  ]

  const files = new Set()

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      const fileMatches = match[1].matchAll(/([a-zA-Z0-9_\-/.]+\.[a-z]{2,4})/g)
      for (const fileMatch of fileMatches) {
        files.add(fileMatch[1])
      }
    }
  }

  return files.size > 0 ? Array.from(files) : null
}

// ══════════════════════════════════════════════════════════════════════════════
// RECONNAISSANCE PHASE EXTRACTORS (🔴 MOST CRITICAL)
// ══════════════════════════════════════════════════════════════════════════════

export function extractReconnaissanceContext(contextData) {
  return {
    filesAnalyzed: extractFilesAnalyzed(contextData),
    edgeCases: extractEdgeCases(contextData),
    techDebt: extractTechDebt(contextData),
    scopeEstimation: extractScopeEstimation(contextData),
    branchingStrategy: extractBranchingStrategy(contextData),
    storybook: extractStorybookNeeds(contextData),
    risks: extractRisks(contextData),
    blindSpots: extractBlindSpots(contextData),
  }
}

function extractFilesAnalyzed(contextData) {
  const text = getContextText(contextData)
  const toolCalls = contextData.toolCalls || []
  const filesAnalyzed = []

  // Get files from tool calls
  const readOps = toolCalls.filter((t) =>
    ['Read', 'ReadFile', 'cat', 'grep'].includes(t.name || t.tool)
  )

  const fileSet = new Set()
  for (const op of readOps) {
    const args = op.args || op.arguments || {}
    const file = args.file || args.path || args.target_file
    if (file) fileSet.add(file)
  }

  // Look for metrics in text (from aurea.recon.analyze_files output)
  const metricsPattern =
    /([a-zA-Z0-9_\-/.]+\.[a-z]{2,4})[:\s]*(\d+)\s*(?:lines|LOC)/gi
  const metricsMatches = text.matchAll(metricsPattern)

  for (const match of metricsMatches) {
    const file = match[1]
    const loc = parseInt(match[2])

    fileSet.add(file)

    // Try to extract more details if available
    const fileContext = text.slice(
      Math.max(0, text.indexOf(file) - 200),
      text.indexOf(file) + 500
    )

    const analysis = {
      path: file,
      type: detectFileType(file),
      loc,
      complexity: extractMetric(fileContext, /complexity[:\s]*(\d+)/i),
      functions: extractMetric(fileContext, /functions?[:\s]*(\d+)/i),
      dependencies: extractArrayMetric(
        fileContext,
        /(?:imports?|depends? on)[:\s]*([^\n]+)/i
      ),
      dependents: extractArrayMetric(
        fileContext,
        /(?:used by|imported by)[:\s]*([^\n]+)/i
      ),
      hasTests: fileContext.match(/test.*exists|has.*tests/i) ? true : false,
      testCoverage: extractMetric(fileContext, /coverage[:\s]*(\d+)%/i),
      duplication: extractMetric(fileContext, /duplication[:\s]*(\d+)/i) || 0,
      i18nHardcoded: extractMetric(
        fileContext,
        /hardcoded.*strings?[:\s]*(\d+)/i
      ),
    }

    filesAnalyzed.push(analysis)
  }

  // Add files from fileSet that weren't in metrics
  for (const file of fileSet) {
    if (!filesAnalyzed.find((f) => f.path === file)) {
      filesAnalyzed.push({
        path: file,
        type: detectFileType(file),
        loc: null,
      })
    }
  }

  return filesAnalyzed.length > 0 ? filesAnalyzed : null
}

function extractEdgeCases(contextData) {
  const text = getContextText(contextData)
  const edgeCases = []

  // Look for edge case patterns
  const patterns = [
    /edge case[:\s]*([^\n]{10,200})/gi,
    /what if[:\s]*([^\n]{10,150})/gi,
    /scenario[:\s]*([^\n]{10,150})/gi,
    /⚠️[:\s]*([^\n]{10,150})/gi,
  ]

  for (const pattern of patterns) {
    const matches = text.matchAll(pattern)
    for (const match of matches) {
      const scenario = match[1].trim()

      // Try to extract file context
      const fileMatch = text
        .slice(Math.max(0, match.index - 100), match.index)
        .match(/([a-zA-Z0-9_\-/.]+\.[a-z]{2,4})/)

      // Try to extract severity
      let severity = 'medium'
      if (
        scenario.match(/critical|severe|breaking|crash|security/i) ||
        text
          .slice(match.index, match.index + 100)
          .match(/critical|severe|high priority/i)
      ) {
        severity = 'critical'
      } else if (scenario.match(/important|significant|major/i)) {
        severity = 'high'
      } else if (scenario.match(/minor|small|trivial/i)) {
        severity = 'low'
      }

      // Check if handled
      const handled = text
        .slice(match.index, match.index + 200)
        .match(/handled|covered|addressed|mitigated/i)
        ? true
        : false

      edgeCases.push({
        file: fileMatch ? fileMatch[1] : null,
        scenario,
        severity,
        handled,
      })
    }
  }

  return edgeCases.length > 0 ? edgeCases : null
}

function extractTechDebt(contextData) {
  const text = getContextText(contextData)
  const techDebt = []

  // Look for tech debt patterns
  const patterns = [
    /tech(?:nical)? debt[:\s]*([^\n]{10,200})/gi,
    /needs refactor(?:ing)?[:\s]*([^\n]{10,150})/gi,
    /should (?:migrate|update|improve)[:\s]*([^\n]{10,150})/gi,
    /⚠️.*(?:debt|refactor|improve)[:\s]*([^\n]{10,150})/gi,
  ]

  for (const pattern of patterns) {
    const matches = text.matchAll(pattern)
    for (const match of matches) {
      const issue = match[1].trim()

      // Try to extract file context
      const fileMatch = text
        .slice(Math.max(0, match.index - 100), match.index)
        .match(/([a-zA-Z0-9_\-/.]+\.[a-z]{2,4})/)

      // Try to extract severity
      let severity = 'medium'
      if (issue.match(/critical|urgent|blocker|security/i)) {
        severity = 'critical'
      } else if (issue.match(/important|significant|high priority/i)) {
        severity = 'high'
      } else if (issue.match(/minor|small|nice to have/i)) {
        severity = 'low'
      }

      // Try to extract effort
      const effortMatch = text
        .slice(match.index, match.index + 200)
        .match(/(\d+)\s*(?:hours?|h\b)/i)
      const effort = effortMatch ? `${effortMatch[1]} hours` : null

      techDebt.push({
        file: fileMatch ? fileMatch[1] : null,
        issue,
        severity,
        effort,
      })
    }
  }

  return techDebt.length > 0 ? techDebt : null
}

function extractScopeEstimation(contextData) {
  const text = getContextText(contextData)

  // Look for estimation patterns
  const originalMatch = text.match(
    /original.*estimate[:\s]*(\d+)\s*(?:hours?|h\b)/i
  )
  const actualMatch = text.match(
    /(?:actual|new|revised).*estimate[:\s]*(\d+)\s*(?:hours?|h\b)/i
  )

  if (!originalMatch && !actualMatch) return null

  // Look for reasons
  const reasons = []
  const reasonsMatch = text.match(
    /(?:reasons?|because|due to)[:\s]*([\s\S]{0,300}?)(?:\n\n|##)/i
  )
  if (reasonsMatch) {
    const items = reasonsMatch[1]
      .split(/\n/)
      .filter((line) => line.trim().match(/^[-•*]\s/))
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    reasons.push(...items)
  }

  return {
    originalEstimate: originalMatch ? `${originalMatch[1]} hours` : null,
    actualEstimate: actualMatch ? `${actualMatch[1]} hours` : null,
    reasons: reasons.length > 0 ? reasons : null,
  }
}

function extractBranchingStrategy(contextData) {
  const text = getContextText(contextData)

  // Look for strategy decision
  let decision = null
  let reason = null

  if (text.match(/single[- ]branch|direct to main/i)) {
    decision = 'single-branch'
    const reasonMatch = text.match(
      /single[- ]branch.*(?:because|reason)[:\s]*([^\n]{10,150})/i
    )
    reason = reasonMatch ? reasonMatch[1].trim() : 'Small task, quick change'
  } else if (text.match(/feature[- ]branch|git flow/i)) {
    decision = 'feature-branch'
    const reasonMatch = text.match(
      /feature[- ]branch.*(?:because|reason)[:\s]*([^\n]{10,150})/i
    )
    reason = reasonMatch
      ? reasonMatch[1].trim()
      : 'Complex task, multiple files'
  } else if (text.match(/hotfix/i)) {
    decision = 'hotfix'
    const reasonMatch = text.match(
      /hotfix.*(?:because|reason)[:\s]*([^\n]{10,150})/i
    )
    reason = reasonMatch ? reasonMatch[1].trim() : 'Critical production issue'
  }

  return decision ? { decision, reason } : null
}

function extractStorybookNeeds(contextData) {
  const text = getContextText(contextData)

  // Look for storybook mentions
  if (!text.match(/storybook|stories/i)) return null

  const storiesNeeded = []

  // Look for story patterns
  const storyMatches = text.matchAll(/stor(?:y|ies)[:\s]*([^\n]{10,100})/gi)
  for (const match of storyMatches) {
    const story = match[1].trim()
    if (
      story.match(/default|loading|error|success|empty|disabled|active|hover/i)
    ) {
      storiesNeeded.push(story)
    }
  }

  return storiesNeeded.length > 0 ? { storiesNeeded } : null
}

function extractRisks(contextData) {
  const text = getContextText(contextData)
  const risks = []

  // Look for risk patterns
  const patterns = [
    /risk[:\s]*([^\n]{10,200})/gi,
    /⚠️[:\s]*([^\n]{10,150})/gi,
    /could break[:\s]*([^\n]{10,150})/gi,
    /might cause[:\s]*([^\n]{10,150})/gi,
  ]

  for (const pattern of patterns) {
    const matches = text.matchAll(pattern)
    for (const match of matches) {
      const risk = match[1].trim()

      // Try to extract severity
      let severity = 'medium'
      if (risk.match(/critical|severe|breaking|blocker/i)) {
        severity = 'critical'
      } else if (risk.match(/high|significant|major/i)) {
        severity = 'high'
      } else if (risk.match(/low|minor|small/i)) {
        severity = 'low'
      }

      // Try to extract mitigation
      const mitigationMatch = text
        .slice(match.index, match.index + 300)
        .match(/(?:mitigation|solution|fix)[:\s]*([^\n]{10,150})/i)
      const mitigation = mitigationMatch ? mitigationMatch[1].trim() : null

      risks.push({
        risk,
        severity,
        mitigation,
      })
    }
  }

  return risks.length > 0 ? risks : null
}

function extractBlindSpots(contextData) {
  const text = getContextText(contextData)
  const blindSpots = []

  // Look for blind spot patterns
  const patterns = [
    /blind spot[:\s]*([^\n]{10,150})/gi,
    /didn't consider[:\s]*([^\n]{10,150})/gi,
    /forgot about[:\s]*([^\n]{10,150})/gi,
    /overlooked[:\s]*([^\n]{10,150})/gi,
    /what about[:\s]*([^\n]{10,150})/gi,
  ]

  for (const pattern of patterns) {
    const matches = text.matchAll(pattern)
    for (const match of matches) {
      blindSpots.push(match[1].trim())
    }
  }

  return blindSpots.length > 0 ? blindSpots : null
}

// ══════════════════════════════════════════════════════════════════════════════
// DEVELOPMENT PHASE EXTRACTORS
// ══════════════════════════════════════════════════════════════════════════════

export function extractDevelopmentContext(contextData) {
  return {
    tddWorkflow: extractTDDWorkflow(contextData),
    codeChanges: extractCodeChanges(contextData),
    testResults: extractTestResults(contextData),
    refactorings: extractRefactorings(contextData),
    storybookStories: extractStorybookStories(contextData),
    commits: extractCommits(contextData),
    pullRequest: extractPullRequest(contextData),
    jiraUpdates: extractJiraUpdates(contextData),
  }
}

function extractTDDWorkflow(contextData) {
  const text = getContextText(contextData)
  const toolCalls = contextData.toolCalls || []

  const testsWrittenFirst = []
  const testsWrittenAfter = []

  // Look for TDD workflow mentions
  if (!text.match(/tdd|test.*first|test.*driven/i)) return null

  // Analyze file operation sequence
  const fileOps = toolCalls
    .filter((t) => ['Edit', 'Write'].includes(t.name || t.tool))
    .map((t) => {
      const args = t.args || t.arguments || {}
      return args.file_path || args.path
    })
    .filter(Boolean)

  // Identify test files
  for (const file of fileOps) {
    if (file.match(/\.test\.|\.spec\.|__tests__/)) {
      // Check if test file was created before implementation
      const implFile = file.replace(/\.test\.|\.spec\./, '.')
      const testIndex = fileOps.indexOf(file)
      const implIndex = fileOps.indexOf(implFile)

      if (implIndex > testIndex) {
        testsWrittenFirst.push(file)
      } else if (implIndex >= 0) {
        testsWrittenAfter.push(file)
      }
    }
  }

  return {
    testsWrittenFirst: testsWrittenFirst.length > 0 ? testsWrittenFirst : [],
    testsWrittenAfter: testsWrittenAfter.length > 0 ? testsWrittenAfter : [],
  }
}

function extractCodeChanges(contextData) {
  const toolCalls = contextData.toolCalls || []

  const created = []
  const modified = []
  const deleted = []

  for (const call of toolCalls) {
    if (call.name === 'Write' || call.tool === 'Write') {
      const args = call.args || call.arguments || {}
      const file = args.file_path || args.path
      if (file) created.push(file)
    }

    if (call.name === 'Edit' || call.tool === 'Edit') {
      const args = call.args || call.arguments || {}
      const file = args.file_path || args.path
      if (file) modified.push(file)
    }

    if (call.name === 'Delete' || call.tool === 'Delete') {
      const args = call.args || call.arguments || {}
      const file = args.file_path || args.path
      if (file) deleted.push(file)
    }
  }

  return {
    created: [...new Set(created)],
    modified: [...new Set(modified)],
    deleted: [...new Set(deleted)],
  }
}

function extractTestResults(contextData) {
  const text = getContextText(contextData)

  // Look for test result patterns
  const passedMatch = text.match(/(\d+)\s*tests?\s*passed/i)
  const failedMatch = text.match(/(\d+)\s*tests?\s*failed/i)
  const skippedMatch = text.match(/(\d+)\s*tests?\s*skipped/i)

  if (!passedMatch && !failedMatch) return null

  const results = {
    passed: passedMatch ? parseInt(passedMatch[1]) : 0,
    failed: failedMatch ? parseInt(failedMatch[1]) : 0,
    skipped: skippedMatch ? parseInt(skippedMatch[1]) : 0,
  }

  // Look for coverage
  const coverageMatch = text.match(
    /coverage[:\s]*(\d+)%.*statements?[:\s]*(\d+)%.*branches?[:\s]*(\d+)%.*functions?[:\s]*(\d+)%/i
  )
  if (coverageMatch) {
    results.coverage = {
      statements: parseInt(coverageMatch[2]) || parseInt(coverageMatch[1]),
      branches: parseInt(coverageMatch[3]) || parseInt(coverageMatch[1]),
      functions: parseInt(coverageMatch[4]) || parseInt(coverageMatch[1]),
      lines: parseInt(coverageMatch[1]),
    }
  }

  return results
}

function extractRefactorings(contextData) {
  const text = getContextText(contextData)
  const refactorings = []

  // Look for refactoring patterns
  const patterns = [
    /refactor(?:ed|ing)?[:\s]*([^\n]{10,200})/gi,
    /extracted[:\s]*([^\n]{10,150})/gi,
    /simplified[:\s]*([^\n]{10,150})/gi,
  ]

  for (const pattern of patterns) {
    const matches = text.matchAll(pattern)
    for (const match of matches) {
      const change = match[1].trim()

      // Try to extract file
      const fileMatch = text
        .slice(Math.max(0, match.index - 100), match.index)
        .match(/([a-zA-Z0-9_\-/.]+\.[a-z]{2,4})/)

      // Try to extract reason
      const reasonMatch = text
        .slice(match.index, match.index + 200)
        .match(/(?:because|reason|to)[:\s]*([^\n]{10,100})/i)

      refactorings.push({
        file: fileMatch ? fileMatch[1] : null,
        change,
        reason: reasonMatch ? reasonMatch[1].trim() : null,
        linesRemoved: null,
        linesAdded: null,
      })
    }
  }

  return refactorings.length > 0 ? refactorings : null
}

function extractStorybookStories(contextData) {
  const text = getContextText(contextData)
  const toolCalls = contextData.toolCalls || []

  // Find story files
  const storyFiles = toolCalls
    .filter((t) => ['Write', 'Edit'].includes(t.name || t.tool))
    .map((t) => {
      const args = t.args || t.arguments || {}
      return args.file_path || args.path
    })
    .filter((f) => f && f.match(/\.stories\./))

  if (storyFiles.length === 0) return null

  const stories = []

  for (const file of storyFiles) {
    // Look for story names in context
    const fileContext = text.slice(
      Math.max(0, text.indexOf(file) - 500),
      text.indexOf(file) + 500
    )

    const storyNames = []
    const storyMatches = fileContext.matchAll(
      /(?:export const|story:)\s*([A-Z][a-zA-Z]+)/g
    )
    for (const match of storyMatches) {
      storyNames.push(match[1])
    }

    stories.push({
      file,
      stories: storyNames.length > 0 ? storyNames : [],
    })
  }

  return stories.length > 0 ? stories : null
}

function extractCommits(contextData) {
  const text = getContextText(contextData)
  const commits = []

  // Look for commit patterns
  const commitMatches = text.matchAll(
    /commit[:\s]*([a-f0-9]{7,40})[:\s]*([^\n]{10,200})/gi
  )
  for (const match of commitMatches) {
    commits.push({
      sha: match[1],
      message: match[2].trim(),
      files: [],
      timestamp: new Date().toISOString(),
    })
  }

  // Look for conventional commit messages in text
  const conventionalMatches = text.matchAll(
    /(feat|fix|refactor|chore|docs|test|style|perf)\([^)]+\):[^\n]{10,200}/gi
  )
  for (const match of conventionalMatches) {
    if (!commits.some((c) => c.message === match[0])) {
      commits.push({
        sha: null,
        message: match[0],
        files: [],
        timestamp: new Date().toISOString(),
      })
    }
  }

  return commits.length > 0 ? commits : null
}

function extractPullRequest(contextData) {
  const text = getContextText(contextData)

  // Look for PR patterns
  const prMatch = text.match(/#(\d+)|PR[:\s]*(\d+)|pull request[:\s]*(\d+)/i)
  if (!prMatch) return null

  const number = parseInt(prMatch[1] || prMatch[2] || prMatch[3])

  // Try to extract title
  const titleMatch = text.match(
    /(?:pr title|pull request)[:\s]*([^\n]{10,100})/i
  )

  // Try to extract URL
  const urlMatch = text.match(/(https:\/\/github\.com\/[^\s]+\/pull\/\d+)/i)

  return {
    number,
    title: titleMatch ? titleMatch[1].trim() : null,
    url: urlMatch ? urlMatch[1] : null,
    reviewers: [],
  }
}

function extractJiraUpdates(contextData) {
  const text = getContextText(contextData)

  // Look for Jira status updates
  const statusMatch = text.match(/(?:jira|ticket).*status[:\s]*([^\n]{5,50})/i)
  if (!statusMatch) return null

  // Look for time logged
  const timeMatch = text.match(/logged[:\s]*(\d+h)/i)

  // Look for comments
  const comments = []
  const commentMatches = text.matchAll(/comment[:\s]*([^\n]{10,200})/gi)
  for (const match of commentMatches) {
    comments.push(match[1].trim())
  }

  return {
    status: statusMatch[1].trim(),
    timeLogged: timeMatch ? timeMatch[1] : null,
    comments: comments.length > 0 ? comments : [],
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ══════════════════════════════════════════════════════════════════════════════

function getContextText(contextData) {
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

function detectFileType(filepath) {
  if (filepath.match(/\.test\.|\.spec\.|__tests__/)) return 'test'
  if (filepath.match(/\.stories\./)) return 'story'
  if (filepath.match(/\.tsx$/)) return 'component'
  if (filepath.match(/\.ts$/) && filepath.match(/\/hooks?\//)) return 'hook'
  if (filepath.match(/\.ts$/) && filepath.match(/\/utils?\//)) return 'util'
  if (filepath.match(/\/api\//)) return 'api'
  return 'other'
}

function extractMetric(text, pattern) {
  const match = text.match(pattern)
  return match ? parseInt(match[1]) : null
}

function extractArrayMetric(text, pattern) {
  const match = text.match(pattern)
  if (!match) return []

  return match[1]
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}
