# Context Management (GCC - Git-Context-Controller)

**Git-Context-Controller** is a system for preserving development context across sessions using git-like snapshot versioning.

---

## 🎯 Problem It Solves

When working with AI assistants (Claude Code, Cursor, etc.):

**Without GCC**:
- ❌ Context lost when compaction occurs
- ❌ Lose progress when terminal closes
- ❌ Forget what you were doing after time away
- ❌ Can't review work history
- ❌ No cross-session continuity

**With GCC**:
- ✅ Context persists across sessions
- ✅ Restore work after terminal closes
- ✅ Review what was done weeks ago
- ✅ Cross-worktree aware
- ✅ Host-agnostic (works with any LLM tool)

---

## 🏗️ Architecture

```
.claude/
├── snapshots/                    # Git-root based (worktree-safe)
│   ├── main/
│   │   └── main-v1-2025-10-08.json
│   ├── develop/
│   │   └── develop-v1-2025-10-08.json
│   └── feature-NT-1234-login/
│       ├── login-started-2025-10-08-14-30.json
│       ├── login-completed-2025-10-08-16-45.json
│       └── login-tests-2025-10-09-10-15.json
└── hooks/
    ├── pre-compact.js            # Auto-snapshot before compaction
    ├── context-utils.js          # Core GCC logic
    └── notification.js           # User notifications
```

**Key Features**:
- **Git-root aware**: Snapshots stored at repository root (shared across worktrees)
- **Parent tracking**: Each snapshot links to previous (git-like history)
- **Branch-specific**: Snapshots organized by branch
- **Worktree-safe**: Multiple worktrees share same snapshot storage

---

## 📦 Components

### **1. MCP Tools** (Aurea MCP Server)

**`aurea.context.create_snapshot`**
- Create manual snapshot
- Called by you or by hook
- Stores structured session state

**`aurea.context.read_snapshot`**
- Read latest or specific snapshot
- Restore previous work
- Cross-session continuity

**`aurea.context.list_snapshots`**
- List snapshot history
- See what was done
- Find specific snapshot

**`aurea.context.summarize_snapshots`** ⭐
- Aggregate multiple snapshots
- Review work across sessions
- Perfect for returning after time away

### **2. PreCompact Hook** (Claude Code)

**`.claude/hooks/pre-compact.js`**
- Executes automatically before compaction
- Extracts session intelligence
- Creates snapshot via `context-utils.js`
- Notifies user

### **3. Core Logic** (context-utils.js)

**`ContextController` class**
- Git-root detection
- Snapshot creation/loading
- Parent tracking
- Worktree-aware

---

## 🚀 Setup

### **Step 1: Install Hook (Claude Code only)**

Copy `pre-compact.js` to your project:

```bash
# In Nauta project (not Aurea MCP)
mkdir -p .claude/hooks
cp /path/to/aurea-mcp/docs/nauta-docs/pre-compact.js .claude/hooks/
```

Also copy `context-utils.js` and `notification.js` from your existing setup.

### **Step 2: Register Hook**

Add to `.claude/settings.local.json`:

```json
{
  "hooks": {
    "PreCompact": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "module",
            "module": "./.claude/hooks/pre-compact.js"
          }
        ]
      }
    ]
  }
}
```

**Note**: Hook is **optional** but recommended for automatic snapshots.

### **Step 3: Configure Aurea MCP**

Ensure Aurea MCP is configured in your MCP settings (should already be done).

### **Step 4: Test**

```bash
# In Claude Code, test MCP tools
aurea.context.list_snapshots()
# Should return empty list if no snapshots yet
```

---

## 💡 Usage

### **Automatic Snapshots** (via Hook)

When context fills up → Claude Code compacts → Hook creates snapshot automatically.

**You don't need to do anything.**

### **Manual Snapshots** (via MCP Tool)

Create snapshot when:
- ✅ Milestone reached (completed feature)
- ✅ Switching tasks (pause current work)
- ✅ Found blocker (preserve findings)
- ✅ End of session (handoff to next day)

**How**:

```javascript
aurea.context.create_snapshot({
  summary: "Completed LoginForm component",
  status: {
    inProgress: ["Write tests"],
    completed: ["LoginForm UI", "Validation logic", "Error handling"],
    blocked: [],
    modified: ["src/components/LoginForm.tsx", "src/hooks/useAuth.ts"]
  },
  nextActions: ["Write unit tests", "Add i18n keys", "Update Storybook"],
  decisions: [
    {
      decision: "Used Zod for validation instead of custom logic",
      rationale: "Zod provides better TypeScript integration and is already in project"
    }
  ],
  notes: "User requested we skip email validation for now (will add later)"
})
```

### **Restore Context** (Discovery Phase)

At start of session, Claude will automatically check for snapshots:

```javascript
aurea.context.list_snapshots()
// Shows history

// If snapshots exist, Claude offers:
// A) Restore last session
// B) Review session history (summarize)
// C) Start fresh

// If you choose A:
aurea.context.read_snapshot()
// Loads latest snapshot with full context

// If you choose B:
aurea.context.summarize_snapshots({ count: 5 })
// Summarizes last 5 sessions
```

### **Review Work History**

See what was done in past:

```javascript
// List all snapshots for branch
aurea.context.list_snapshots()

// Summarize last 10 sessions
aurea.context.summarize_snapshots({ count: 10 })

// Summarize sessions since specific date
aurea.context.summarize_snapshots({ since: "2025-10-01T00:00:00Z" })

// Read specific snapshot
aurea.context.read_snapshot({ id: "login-completed-2025-10-08-16-45" })
```

---

## 🌳 Git Worktree Workflow

### **Why Worktrees?**

Multiple features in parallel = multiple worktrees:
- Each worktree = separate Claude Code session
- Work on multiple features simultaneously
- No branch switching (no state loss)

### **How It Works**:

```bash
# Create worktree for feature
git worktree add ../nauta-feature-login feature/NT-1234-login

# Open Claude Code in worktree
cd ../nauta-feature-login
code .

# Work in this worktree
# Snapshots saved to .claude/snapshots/feature-NT-1234-login/
```

**Snapshots are shared** across all worktrees (git-root based):
- Snapshot in worktree A → visible in worktree B
- Same branch = same snapshot history
- Cross-worktree continuity guaranteed

### **Example Multi-Worktree Setup**:

```
nauta-view/                        # Main worktree (develop)
├── .claude/
│   └── snapshots/
│       ├── develop/
│       ├── feature-NT-1234-login/
│       └── feature-NT-5678-dashboard/

../nauta-login/                    # Worktree 1 (feature/NT-1234-login)
└── [shares .claude/snapshots/]

../nauta-dashboard/                # Worktree 2 (feature/NT-5678-dashboard)
└── [shares .claude/snapshots/]
```

All worktrees read/write to **same snapshot storage**.

---

## 📸 Snapshot Format

```json
{
  "id": "login-completed-2025-10-08-16-45",
  "parent": "login-started-2025-10-08-14-30",
  "branch": "feature/NT-1234-login",
  "timestamp": "2025-10-08T16:45:23.456Z",
  "gitRoot": "/Users/user/projects/nauta-view",
  "summary": "Completed LoginForm component",

  "status": {
    "inProgress": ["Write tests"],
    "completed": ["LoginForm UI", "Validation logic"],
    "blocked": [],
    "modified": ["src/components/LoginForm.tsx"]
  },

  "dependencies": {
    "critical": ["React 18", "Zod"],
    "integrations": ["Supabase Auth"],
    "hooks": []
  },

  "decisions": [
    {
      "decision": "Used Zod for validation",
      "rationale": "Better TypeScript integration",
      "impact": "High"
    }
  ],

  "knowledge": {
    "patterns": ["TDD", "KISS"],
    "architecture": ["Feature branches"],
    "conventions": ["Conventional commits"]
  },

  "nextActions": ["Write tests", "Add i18n keys"],
  "notes": "Skip email validation for now"
}
```

---

## 🔧 Advanced Usage

### **Find Specific Snapshot**

```javascript
// List snapshots to find ID
aurea.context.list_snapshots()

// Read specific one
aurea.context.read_snapshot({ id: "login-completed-2025-10-08-16-45" })
```

### **Cross-Branch Review**

```javascript
// Review work done on different branch
aurea.context.list_snapshots({ branch: "feature/NT-1234-login" })
aurea.context.summarize_snapshots({ branch: "feature/NT-1234-login", count: 5 })
```

### **Date Range Summary**

```javascript
// What was done in October?
aurea.context.summarize_snapshots({
  since: "2025-10-01T00:00:00Z",
  branch: "feature/NT-1234-login"
})
```

---

## 🎯 Best Practices

### **DO**:
- ✅ Create snapshot before switching tasks
- ✅ Create snapshot when blocked
- ✅ Let hook create snapshots automatically
- ✅ Review history when returning after time away
- ✅ Use worktrees for parallel work

### **DON'T**:
- ❌ Create snapshot every 5 minutes (too frequent)
- ❌ Forget to check context history at start of session
- ❌ Ignore snapshot restoration offer from discovery phase

---

## 🐛 Troubleshooting

### **Hook not executing?**

Check `.claude/settings.local.json` has PreCompact hook registered.

### **Snapshots not saving?**

1. Check file permissions on `.claude/snapshots/`
2. Check hook logs in terminal
3. Ensure `context-utils.js` and `notification.js` are present

### **MCP tools not available?**

1. Check Aurea MCP is running: `ps aux | grep aurea`
2. Restart Claude Code
3. Check MCP configuration in Claude Code settings

### **Snapshots not shared across worktrees?**

Ensure all worktrees are from same git repository (same git-root).

```bash
git worktree list
# Should show same repo path for all worktrees
```

---

## 📊 Context Snapshot vs Host Compaction

| Feature | Host Compaction | GCC Snapshot |
|---------|----------------|--------------|
| **Format** | Text summary (unstructured) | JSON (structured) |
| **Accessibility** | Internal state (not accessible) | Filesystem (programmatically accessible) |
| **Cross-session** | ❌ Lost when terminal closes | ✅ Persists across sessions |
| **Host-agnostic** | ❌ Claude Code specific | ✅ Works with any host |
| **Historical review** | ❌ Not available | ✅ Full history |
| **Worktree-aware** | ❌ No | ✅ Yes |

**They complement each other**:
- Host compaction = compress conversation (internal)
- GCC snapshot = preserve context (external, persistent)

---

## 🔗 Related Docs

- **Discovery Phase**: `.claude/commands/discovery.md` (Step 0: Check Context History)
- **Development Guide**: `docs/DEVELOPMENT_GUIDE.md` (When to snapshot)
- **Branching Strategy**: `docs/BRANCHING_STRATEGY.md` (Worktree workflow)

---

## 💡 Summary

**GCC provides**:
- 📸 Persistent context snapshots (JSON)
- 🔄 Cross-session continuity
- 🌳 Worktree-aware storage
- 📊 Historical review across sessions
- 🔧 Host-agnostic (Claude Code, Cursor, etc.)

**Use it when**:
- Starting new session (restore context)
- Switching tasks (preserve state)
- Found blocker (document findings)
- Returning after time away (review history)
- Working with worktrees (shared context)

**It's like git for your development context.**
