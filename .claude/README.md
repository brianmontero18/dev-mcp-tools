# 📁 Claude Code Configuration

**Project**: nauta-dev-mcp  
**Type**: Project Configuration (NOT a Plugin)  
**Status**: ✅ Production Ready

---

## 🎯 Quick Start

This directory contains Claude Code configuration for the Aurea MCP Server project.

### What You Can Do

1. **Use Slash Commands**: `/qnew`, `/qplan`, `/qcode`, `/qcheck`, `/qgit`, etc.
2. **Invoke Agents**: TDD Lead, Frontend Architect, Code Review Gate, etc.
3. **Auto Snapshots**: Context automatically saved before compaction
4. **Project Guidelines**: Development standards in `CLAUDE.md`

---

## 📋 Directory Structure

```
.claude/
├── settings.local.json       # Hook configuration & permissions
├── CLAUDE.md                 # Project guidelines & best practices
│
├── hooks/                    # Event handlers
│   ├── pre-compact.js        # Auto-snapshot before compaction
│   ├── context-utils.js      # GCC context controller
│   ├── notification.js       # System notifications
│   ├── pre-tool-use.js       # Voice-hooks integration
│   └── post-tool-use.js      # Voice-hooks integration
│
├── commands/                 # Slash commands
│   ├── qnew.md              # Start new feature
│   ├── qplan.md             # Analyze codebase
│   ├── qcode.md             # Implement with TDD
│   ├── qcheck.md            # Code review
│   ├── qgit.md              # Git workflow
│   └── ...
│
├── agents/                   # Specialized subagents
│   ├── tdd-lead.md          # TDD specialist
│   ├── frontend-architect.md # Frontend expert
│   ├── code-review-gate.md  # Quality gate
│   └── ...
│
└── snapshots/               # Context snapshots (GCC)
    └── [branch]/
        └── [snapshot-id].json
```

---

## 🔧 Configuration Files

### `settings.local.json`

Contains hook configurations:

- **PreCompact**: Auto-snapshot before context compaction
- **Stop**: Voice-hooks integration
- **PreToolUse**: Security filters
- **PostToolUse**: Output processing

### `CLAUDE.md`

Project guidelines:

- Implementation best practices (TDD, KISS, YAGNI, DRY)
- Testing standards (GWT pattern)
- Git conventions
- Security & token protection
- GCC context management

---

## 🚀 Key Features

### 1. Git-Context-Controller (GCC)

Automatic context snapshots before compaction:

- **Location**: `.claude/snapshots/[branch]/`
- **Format**: Git-style with parent/branch/timestamp
- **Trigger**: Auto (before compaction) or manual
- **Restore**: Load previous session context

### 2. Slash Commands

Quick development workflows:

- `/qnew` - Start new feature
- `/qplan` - Analyze codebase
- `/qcode` - Implement with TDD
- `/qcheck` - Code review
- `/qgit` - Git workflow

### 3. Specialized Agents

Expert subagents for specific tasks:

- **TDD Lead**: Test-driven development
- **Frontend Architect**: UI/UX architecture
- **Code Review Gate**: Quality assurance
- **GraphQL Apollo Engineer**: GraphQL expertise
- **Mongo Analyst**: MongoDB optimization

---

## 📚 Documentation

| Document                  | Purpose                            |
| :------------------------ | :--------------------------------- |
| `CLAUDE.md`               | Project guidelines & standards     |
| `SETUP_VERIFICATION.md`   | Setup validation & test results    |
| `STRUCTURE_VALIDATION.md` | Structure correctness confirmation |
| `commands/README.md`      | Slash commands documentation       |
| `snapshots/README.md`     | GCC snapshot documentation         |

---

## ✅ Validation Status

All components verified against official documentation:

- ✅ Settings configured correctly
- ✅ Hooks working (tested with manual execution)
- ✅ Scripts executable and functional
- ✅ Commands accessible via slash interface
- ✅ Agents registered and invocable
- ✅ Snapshots creating successfully

**See**: `SETUP_VERIFICATION.md` for detailed test results

---

## 🔗 Official References

- [Claude Code Hooks](https://docs.claude.com/en/docs/claude-code/hooks)
- [Settings Configuration](https://docs.claude.com/en/docs/claude-code/settings)
- [Slash Commands](https://docs.claude.com/en/docs/claude-code/slash-commands)
- [Subagents](https://docs.claude.com/en/docs/claude-code/subagents)

---

## ⚠️ Important Note

This is a **PROJECT CONFIGURATION**, not a **PLUGIN**.

**You DON'T need**:

- ❌ `.claude-plugin/` directory
- ❌ `plugin.json` file
- ❌ `${CLAUDE_PLUGIN_ROOT}` variable

**You HAVE (correct)**:

- ✅ `.claude/settings.local.json`
- ✅ `$CLAUDE_PROJECT_DIR` variable
- ✅ Project-specific configuration

**See**: `STRUCTURE_VALIDATION.md` for detailed comparison

---

**Last Updated**: 2025-10-14  
**Status**: ✅ Production Ready
