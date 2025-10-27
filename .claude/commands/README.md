# Claude Code Slash Commands

Quick reference for development workflow commands.

## 🚀 Development Flow Commands

| Command | Purpose | When to Use |
|---------|---------|-------------|
| `qnew` | Start new feature/task | Beginning any new work |
| `qplan` | Analyze codebase & plan | Before implementing complex features |
| `qcode` | Implement solution | After planning is complete |
| `qcheck` | Comprehensive code review | After major implementation |
| `qcheckf` | Function-focused review | Review specific functions |
| `qcheckt` | Test-focused review | Review test quality |
| `qux` | Generate UX test scenarios | Before releasing features |
| `qgit` | Git workflow automation | Ready to commit changes |

## 📋 Typical Workflow

```mermaid
graph TD
    A[qnew] --> B[qplan] 
    B --> C[qcode]
    C --> D[qcheck]
    D --> E{Issues?}
    E -->|Yes| F[Fix Issues] --> D
    E -->|No| G[qux]
    G --> H[qgit]
    H --> I[Done]
```

## 🔍 Command Details

### `qnew` - New Task Setup
- Reviews all CLAUDE.md best practices
- Asks clarifying questions
- Confirms understanding of requirements

### `qplan` - Codebase Analysis  
- Finds similar implementations
- Ensures consistency with existing patterns
- Identifies reusable components
- Validates minimal changes approach

### `qcode` - Implementation
- Follows TDD methodology
- Runs tests and quality checks
- Applies prettier formatting
- Executes typecheck and linting

### `qcheck` - Full Code Review
- Reviews functions, tests, and implementation
- Applies all CLAUDE.md checklists
- Senior engineer perspective
- Comprehensive quality assessment

### `qcheckf` - Function Review
- Focuses only on function quality
- Checks readability, complexity, testability
- Validates naming conventions
- Assesses refactoring needs

### `qcheckt` - Test Review
- Validates test quality and coverage
- Checks for proper assertions
- Ensures edge case coverage
- Reviews test structure and grouping

### `qux` - UX Testing
- Generates comprehensive test scenarios
- Prioritizes by importance
- Covers accessibility and performance
- Mobile and cross-browser considerations

### `qgit` - Git Automation
- Stages all changes
- Creates conventional commit
- Pushes to remote branch
- Follows project commit standards

## 💡 Tips

- **Use commands in sequence**: qnew → qplan → qcode → qcheck → qux → qgit
- **Skip steps when appropriate**: For small changes, qnew → qcode → qgit may suffice
- **Iterate on feedback**: Use qcheckf/qcheckt for focused reviews after fixes
- **Always qcheck before qgit**: Ensure quality before committing