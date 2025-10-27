# Context Snapshots - Git-Context-Controller (GCC)

This directory contains context snapshots organized by git branch, implementing the Git-Context-Controller pattern for long-term AI agent memory.

## Structure

```
snapshots/
├── main/
│   ├── stable-v1-2025-09-03.json
│   └── stable-v2-2025-09-04.json
├── develop/  
│   └── pre-release-v1-2025-09-03.json
├── feature-NT-1050-documents-new-ui/
│   ├── documents-ui-v1-2025-09-02.json
│   ├── documents-ui-v2-2025-09-02.json
│   └── documents-ui-v3-2025-09-03.json
└── [branch-name]/
    └── [snapshot-id].json
```

## Snapshot Format

Each snapshot is a JSON file containing:

- `id`: Unique snapshot identifier
- `parent`: Previous snapshot ID (git-like history)
- `branch`: Git branch when snapshot was taken
- `timestamp`: ISO timestamp
- `summary`: Human-readable summary of session
- `status`: Current work status (inProgress, completed, blocked)
- `dependencies`: System dependencies and integrations
- `decisions`: Important decisions made and rationale
- `knowledge`: Code patterns and architecture learned

## Git Worktree Compatible

This directory is shared across all git worktrees of the same repository, ensuring consistent context history regardless of which worktree you're working in.

## Usage

Snapshots are automatically created by the `pre-compact.js` hook when Claude's context approaches limits. They can also be manually triggered or referenced for context restoration in future sessions.