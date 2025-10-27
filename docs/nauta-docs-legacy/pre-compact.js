// .claude/hooks/pre-compact.js
// Git-Context-Controller (GCC) - Context snapshots before compaction

import { contextController } from './context-utils.js';
import { notifyUser } from './notification.js';

export default function preCompact(contextData, compactionReason) {
  try {
    console.log('🔄 Pre-compaction triggered:', compactionReason);

    // Extract current session intelligence
    const sessionIntelligence = extractSessionContext(contextData);

    // Auto-generate snapshot summary
    const summary = generateSnapshotSummary(sessionIntelligence);

    // Create the context snapshot (GCC COMMIT)
    const snapshotPath = contextController.createContextSnapshot(summary, sessionIntelligence);

    // Notify user about snapshot creation
    notifyUser(
      '📸 Context Snapshot Created',
      `Session context saved before compaction: ${contextController.getCurrentBranch()}`,
      'normal'
    );

    // Generate handoff context for next session
    const handoffContext = createHandoffContext(sessionIntelligence);

    return {
      snapshotPath,
      handoffContext,
      preserveEssentials: extractEssentialContext(sessionIntelligence)
    };

  } catch (error) {
    console.error('Pre-compact hook error:', error);
    // Fail gracefully - don't block compaction
    return {
      error: error.message,
      fallbackHandoff: 'Context preservation failed, proceeding with standard compaction'
    };
  }
}

function extractSessionContext(contextData) {
  // Parse context to extract structured intelligence
  const context = {
    // Current work status
    status: {
      inProgress: extractTasks(contextData, 'in_progress'),
      completed: extractTasks(contextData, 'completed'),
      blocked: extractTasks(contextData, 'blocked'),
      modified: extractModifiedFiles(contextData)
    },

    // System dependencies discovered
    dependencies: {
      critical: extractCriticalDeps(contextData),
      integrations: extractIntegrations(contextData),
      hooks: extractHookFiles(contextData)
    },

    // Decisions and rationale
    decisions: extractDecisions(contextData),

    // Knowledge patterns learned
    knowledge: {
      patterns: extractCodePatterns(contextData),
      architecture: extractArchitectureInfo(contextData),
      conventions: extractConventions(contextData)
    },

    // Session metadata
    tools: extractToolsUsed(contextData),
    nextActions: extractNextActions(contextData)
  };

  return context;
}

function generateSnapshotSummary(intelligence) {
  // Auto-generate meaningful summary based on session activity
  const { status, tools, decisions } = intelligence;

  if (status.completed.length > 0) {
    return `Completed: ${status.completed.slice(0, 2).join(', ')}`;
  }

  if (status.inProgress.length > 0) {
    return `Working on: ${status.inProgress[0]}`;
  }

  if (decisions.length > 0) {
    return `Decisions: ${decisions[0].decision}`;
  }

  if (tools.length > 0) {
    return `Tools session: ${tools.slice(0, 3).join(', ')}`;
  }

  return `Session ${new Date().toISOString().split('T')[0]}`;
}

function createHandoffContext(intelligence) {
  // Create concise handoff for next session
  const parts = [];

  parts.push(`# 🔄 Context Handoff - ${new Date().toISOString().split('T')[0]}`);
  parts.push('');

  if (intelligence.status.inProgress.length > 0) {
    parts.push('## 📋 In Progress');
    intelligence.status.inProgress.forEach(t => parts.push(`- [ ] ${t}`));
    parts.push('');
  }

  if (intelligence.status.completed.length > 0) {
    parts.push('## ✅ Recently Completed');
    intelligence.status.completed.slice(0, 5).forEach(t => parts.push(`- [x] ${t}`));
    parts.push('');
  }

  if (intelligence.nextActions.length > 0) {
    parts.push('## 🎯 Next Actions');
    intelligence.nextActions.forEach(a => parts.push(`- ${a}`));
    parts.push('');
  }

  if (intelligence.decisions.length > 0) {
    parts.push('## 🧠 Key Decisions');
    intelligence.decisions.slice(0, 3).forEach(d => {
      parts.push(`- **${d.decision}**: ${d.rationale}`);
    });
    parts.push('');
  }

  return parts.join('\n').trim();
}

function extractEssentialContext(intelligence) {
  // Extract only the most critical context to preserve after compaction
  return {
    currentBranch: contextController.getCurrentBranch(),
    activeTasks: intelligence.status.inProgress.slice(0, 3),
    criticalDecisions: intelligence.decisions.slice(0, 2),
    nextImmediate: intelligence.nextActions.slice(0, 2)
  };
}

// ──────────────────────────────────────────────────────────
// Simple Extractors (parse contextData text)
// ──────────────────────────────────────────────────────────

function getContextText(contextData) {
  // Extract text from context data structure
  if (!contextData) return '';

  let text = '';

  // Try to get messages
  if (contextData.messages && Array.isArray(contextData.messages)) {
    text = contextData.messages
      .map(m => {
        if (typeof m === 'string') return m;
        if (m.content) return m.content;
        if (m.text) return m.text;
        return '';
      })
      .join('\n');
  }

  // Fallback: stringify entire context
  if (!text && contextData) {
    try {
      text = JSON.stringify(contextData);
    } catch {
      text = String(contextData);
    }
  }

  return text;
}

function extractTasks(contextData, status) {
  // Look for TodoWrite tool calls if available
  if (contextData.toolCalls && Array.isArray(contextData.toolCalls)) {
    const todoWrites = contextData.toolCalls.filter(t =>
      t.name === 'TodoWrite' || t.tool === 'TodoWrite'
    );

    if (todoWrites.length > 0) {
      const latest = todoWrites[todoWrites.length - 1];
      const todos = latest.args?.todos || latest.arguments?.todos || [];

      return todos
        .filter(todo => todo.status === status)
        .map(todo => todo.content || todo.activeForm)
        .filter(Boolean);
    }
  }

  // Fallback: text parsing
  const text = getContextText(contextData);
  const tasks = [];

  // Look for checkboxes
  if (status === 'completed') {
    const completed = text.match(/- \[x\] (.+)/gi) || [];
    tasks.push(...completed.map(m => m.replace(/- \[x\]\s*/i, '').trim()));
  }

  if (status === 'in_progress') {
    const inProgress = text.match(/- \[ \] (.+)/gi) || [];
    tasks.push(...inProgress.map(m => m.replace(/- \[ \]\s*/i, '').trim()));
  }

  // Deduplicate and limit
  return [...new Set(tasks)].slice(0, 10);
}

function extractModifiedFiles(contextData) {
  // Look for file operation tool calls
  if (contextData.toolCalls && Array.isArray(contextData.toolCalls)) {
    const fileOps = contextData.toolCalls.filter(t =>
      ['Edit', 'Write', 'NotebookEdit'].includes(t.name || t.tool)
    );

    const files = fileOps
      .map(op => {
        const args = op.args || op.arguments || {};
        return args.file_path || args.notebook_path || args.path;
      })
      .filter(Boolean);

    return [...new Set(files)];
  }

  // Fallback: look for file paths in text
  const text = getContextText(contextData);
  const filePaths = text.match(/[a-zA-Z0-9_\-]+\/[a-zA-Z0-9_\-/.]+\.(ts|js|tsx|jsx|json|md)/g) || [];

  return [...new Set(filePaths)].slice(0, 20);
}

function extractToolsUsed(contextData) {
  if (contextData.toolCalls && Array.isArray(contextData.toolCalls)) {
    const tools = contextData.toolCalls
      .map(t => t.name || t.tool)
      .filter(Boolean);

    return [...new Set(tools)];
  }

  return [];
}

function extractNextActions(contextData) {
  const text = getContextText(contextData);

  // Look for "Next steps" or "Next actions" sections
  const nextMatch = text.match(/(?:next steps?|next actions?|todo|to-?do):?\s*([^\n]+(?:\n-[^\n]+)*)/i);

  if (nextMatch) {
    const items = nextMatch[1]
      .split('\n')
      .filter(line => line.trim())
      .map(line => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    return items.slice(0, 5);
  }

  // Look for bullet points near end of text
  const lastPart = text.slice(-2000);
  const bullets = lastPart.match(/^[-•*]\s+(.+)$/gm) || [];

  return bullets
    .map(b => b.replace(/^[-•*]\s+/, '').trim())
    .slice(-5);
}

function extractDecisions(contextData) {
  const text = getContextText(contextData);
  const decisions = [];

  // Look for decision patterns
  const patterns = [
    /decided to (.+?)(?:\n|\.)/gi,
    /decision: (.+?)(?:\n|\.)/gi,
    /chose to (.+?)(?:\n|\.)/gi,
    /went with (.+?)(?:\n|\.)/gi
  ];

  patterns.forEach(pattern => {
    const matches = [...text.matchAll(pattern)];
    matches.forEach(match => {
      decisions.push({
        decision: match[1].trim(),
        rationale: 'Mentioned in session'
      });
    });
  });

  return decisions.slice(0, 5);
}

function extractCriticalDeps(contextData) {
  const text = getContextText(contextData);
  const deps = [];

  // Look for package/dependency mentions
  const packages = text.match(/(?:react|typescript|next\.?js|vitest|jest|tailwind|zod|prisma|supabase|node)/gi) || [];

  return [...new Set(packages.map(p => p.toLowerCase()))].slice(0, 5);
}

function extractIntegrations(contextData) {
  const text = getContextText(contextData);
  const integrations = [];

  // Look for service mentions
  if (text.match(/jira|atlassian/i)) integrations.push('Jira');
  if (text.match(/github|git/i)) integrations.push('GitHub');
  if (text.match(/figma/i)) integrations.push('Figma');
  if (text.match(/supabase/i)) integrations.push('Supabase');
  if (text.match(/vercel/i)) integrations.push('Vercel');

  return integrations;
}

function extractHookFiles(contextData) {
  const text = getContextText(contextData);
  const hookFiles = text.match(/\.claude\/hooks\/[a-zA-Z0-9_\-]+\.js/g) || [];

  return [...new Set(hookFiles)];
}

function extractCodePatterns(contextData) {
  const text = getContextText(contextData);
  const patterns = [];

  if (text.match(/tdd|test.driven.development/i)) patterns.push('TDD');
  if (text.match(/kiss|keep.it.simple/i)) patterns.push('KISS');
  if (text.match(/yagni/i)) patterns.push('YAGNI');
  if (text.match(/dry|don't.repeat/i)) patterns.push('DRY');

  return patterns;
}

function extractArchitectureInfo(contextData) {
  const text = getContextText(contextData);
  const architecture = [];

  if (text.match(/feature.branch/i)) architecture.push('Feature branches');
  if (text.match(/main.*develop/i)) architecture.push('main → develop flow');
  if (text.match(/worktree/i)) architecture.push('Git worktrees');
  if (text.match(/monorepo/i)) architecture.push('Monorepo');

  return architecture;
}

function extractConventions(contextData) {
  const text = getContextText(contextData);
  const conventions = [];

  if (text.match(/conventional.commit/i)) conventions.push('Conventional commits');
  if (text.match(/eslint/i)) conventions.push('ESLint');
  if (text.match(/prettier/i)) conventions.push('Prettier');
  if (text.match(/typescript/i)) conventions.push('TypeScript strict mode');

  return conventions;
}
