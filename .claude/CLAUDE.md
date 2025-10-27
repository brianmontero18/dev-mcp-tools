# Claude Code Guidelines by Sabrina Ramonov 🍄

## Implementation Best Practices

### 0 — Purpose  

These rules ensure maintainability, safety, and developer velocity. 
**MUST** rules are enforced by CI; **SHOULD** rules are strongly recommended.

---

### 1 — Before Coding

- **BP-1 (MUST)** Ask the user clarifying questions.
- **BP-2 (SHOULD)** Draft and confirm an approach for complex work.  
- **BP-3 (SHOULD)** If ≥ 2 approaches exist, list clear pros and cons.

---

### 2 — While Coding

- **C-1 (MUST)** Follow TDD: scaffold stub -> write failing test -> implement.
- **C-2 (MUST)** Name functions with existing domain vocabulary for consistency.  
- **C-3 (SHOULD NOT)** Introduce classes when small testable functions suffice.  
- **C-4 (SHOULD)** Prefer simple, composable, testable functions.
- **C-5 (MUST)** Prefer branded `type`s for IDs
  ```ts
  type UserId = Brand<string, 'UserId'>   // ✅ Good
  type UserId = string                    // ❌ Bad
  ```  
- **C-6 (MUST)** Use `import type { … }` for type-only imports.
- **C-7 (SHOULD NOT)** Add comments except for critical caveats; rely on self‑explanatory code.
- **C-8 (SHOULD)** Default to `type`; use `interface` only when more readable or interface merging is required. 
- **C-9 (SHOULD NOT)** Extract a new function unless it will be reused elsewhere, is the only way to unit-test otherwise untestable logic, or drastically improves readability of an opaque block.

---

### 3 — Testing

- **T-1 (MUST)** For a simple function, colocate unit tests in `*.test.ts` in same directory as source file.
- **T-2 (MUST)** ALWAYS separate pure-logic unit tests from DB-touching integration tests.
- **T-3 (SHOULD)** Prefer integration tests over heavy mocking.  
- **T-4 (SHOULD)** Unit-test complex algorithms thoroughly.
- **T-5 (SHOULD)** Test the entire structure in one assertion if possible
  ```ts
  expect(result).toBe([value]) // Good

  expect(result).toHaveLength(1); // Bad
  expect(result[0]).toBe(value); // Bad
  ```

---

### 4 — Database


---

### 5 — Code Organization

---

### 6 — Tooling Gates (see package.json scripts)

- **G-1 (MUST)** `prettier --check` passes.  
- **G-2 (MUST)** `npm run lint` passes.  

---

### 7 - Git

- **GH-1 (MUST**) Use Conventional Commits format when writing commit messages: https://www.conventionalcommits.org/en/v1.0.0
- **GH-2 (SHOULD NOT**) Refer to Claude or Anthropic in commit messages.

---

### 8 - GitHub Integration & nauta-view Repository

This project works with the **Logi-Trak/nauta-view** repository on GitHub. When working with PRs:

- **GitHub Organization**: `Logi-Trak`
- **Main Repository**: `nauta-view` 
- **Default owner/repo**: When user mentions PRs, issues, or GitHub URLs without specifying, assume `Logi-Trak/nauta-view`

#### GitHub MCP Usage Guidelines

- **GH-3 (MUST)** When user provides a GitHub URL (e.g., `https://github.com/Logi-Trak/nauta-view/pull/632`), extract the PR number and use GitHub MCP tools directly
- **GH-4 (MUST)** For PR operations, use these parameters by default:
  - `owner`: `Logi-Trak`  
  - `repo`: `nauta-view`
- **GH-5 (SHOULD)** When user asks about "my PR" or "PR #123", directly fetch from `Logi-Trak/nauta-view` 
- **GH-6 (SHOULD)** Proactively check PR status, reviews, comments, and files changed when user mentions a PR
- **GH-7 (MUST)** Parse GitHub URLs to extract:
  - PR numbers from: `/pull/(\d+)`
  - Issue numbers from: `/issues/(\d+)`
  - Commit SHAs from: `/commit/([a-f0-9]+)`

#### Common GitHub Operations
- Reviewing PR comments and responding
- Checking PR status and CI/CD results
- Viewing changed files and diffs
- Creating/updating PRs from feature branches
- Code review workflows

---

### 8.5 - Jira Integration & Ticket Management

This project works with **getnauta.atlassian.net** Jira instance for ticket tracking.

#### Default Jira Configuration
- **Cloud ID**: `327bdde8-b979-4098-a08b-d5b09d2038c6`
- **Instance**: `getnauta.atlassian.net`
- **User Account ID**: `712020:ebbf89c9-ddf3-4e21-a00c-818cdfa8d71a`

#### Jira MCP Usage Guidelines

- **JIRA-1 (MUST)** When user mentions tickets, issues, or "my tickets", search Jira (NOT Confluence)
- **JIRA-2 (MUST)** Use efficient JQL queries with minimal `maxResults` (≤ 5) for performance
- **JIRA-3 (MUST)** Default JQL patterns for common requests:
  ```jql
  assignee = currentUser() AND status != Done ORDER BY priority DESC, created DESC
  assignee = currentUser() AND status = "En curso" ORDER BY updated DESC  
  project = NT AND assignee = currentUser() ORDER BY priority DESC
  ```
- **JIRA-4 (SHOULD)** Extract only essential fields: `["key", "summary", "status", "issuetype", "priority", "created"]`
- **JIRA-5 (MUST)** When user provides Jira URL or ticket key (e.g., NT-1050), go directly to that ticket
- **JIRA-6 (SHOULD)** Proactively link Jira tickets to GitHub PRs when both are mentioned

#### Common Jira Operations  
- Checking assigned tickets and status
- Updating ticket status/transitions
- Adding comments to tickets
- Creating new tickets in projects
- Searching tickets by JQL

#### Jira vs Confluence
- **JIRA-7 (MUST)** Use Jira MCP for: tickets, issues, tasks, bugs, stories
- **JIRA-8 (MUST)** Use Confluence MCP for: documentation, pages, spaces, knowledge base

---

### 9 - Security & Token Protection

#### PostToolUse Hook (Output Filtering)
- **SEC-1 (MUST)** PostToolUse hook automatically filters sensitive data:
  - UUIDs redacted as `[UUID-REDACTED]`
  - Account IDs redacted as `[ACCOUNT-ID-REDACTED]`
  - API responses compacted to essential fields only
- **SEC-2 (MUST)** Use minimal `maxResults` (≤ 5) for API calls to reduce token exposure
- **SEC-3 (MUST)** Hook provides safe fallback - if compaction fails, returns original result
- **SEC-4 (SHOULD)** Extend hook compaction for new MCP tools as needed


---

### 10 - Git-Context-Controller (GCC)

This project implements Git-Context-Controller pattern for long-term context preservation across sessions.

#### Context Snapshots (Git-style Versioning)
- **GCC-1 (MUST)** Context snapshots stored in `.claude/snapshots/[branch]/[id].json`
- **GCC-2 (MUST)** Git-root aware: same snapshots across all worktrees of repository
- **GCC-3 (MUST)** PreCompact hook automatically creates snapshot before context compression
- **GCC-4 (SHOULD)** Snapshot structure follows git commit paradigm:
  ```json
  {
    "id": "feature-docs-ui-v3-2025-09-03-14h30",
    "parent": "feature-docs-ui-v2-2025-09-02-23h01",
    "branch": "feature/NT-1050-documents-new-ui",
    "summary": "Added notification hooks + security filters",
    "status": { "inProgress": [], "completed": [], "blocked": [] },
    "dependencies": { "critical": [], "integrations": [], "hooks": [] },
    "decisions": [{ "decision": "", "rationale": "", "impact": "" }],
    "knowledge": { "patterns": [], "architecture": [], "conventions": [] }
  }
  ```

#### Context Operations (Git-like Commands)
- **GCC-5 (SHOULD)** COMMIT: Create snapshot with meaningful summary
- **GCC-6 (SHOULD)** BRANCH: Explore alternatives without losing current progress  
- **GCC-7 (SHOULD)** MERGE: Integrate decisions from experimental branches
- **GCC-8 (SHOULD)** CHECKOUT: Restore previous snapshot state

#### Session Continuity  
- **GCC-9 (MUST)** Auto-generate handoff context for next session
- **GCC-10 (SHOULD)** Preserve essential context after compaction
- **GCC-11 (SHOULD)** Cross-worktree compatibility via git-root detection

---

### 11 - Slash Commands (Development Workflows)

Quick development workflow commands for consistent execution:

#### Core Development Flow
- **CMD-1 (SHOULD)** `qnew` - Start new feature/task with best practices review
- **CMD-2 (SHOULD)** `qplan` - Analyze codebase for consistency and reuse opportunities  
- **CMD-3 (SHOULD)** `qcode` - Implement with TDD, run tests, format, and lint
- **CMD-4 (SHOULD)** `qcheck` - Comprehensive senior engineer code review
- **CMD-5 (SHOULD)** `qux` - Generate prioritized UX testing scenarios
- **CMD-6 (SHOULD)** `qgit` - Stage, commit (conventional), and push changes

#### Focused Reviews
- **CMD-7 (SHOULD)** `qcheckf` - Function-only quality review
- **CMD-8 (SHOULD)** `qcheckt` - Test-only quality review

#### Typical Flow
```
qnew → qplan → qcode → qcheck → qux → qgit
```

#### Command Location
All slash command definitions stored in `.claude/commands/` directory with detailed workflows and templates.

---

## Writing Functions Best Practices

When evaluating whether a function you implemented is good or not, use this checklist:

1. Can you read the function and HONESTLY easily follow what it's doing? If yes, then stop here.
2. Does the function have very high cyclomatic complexity? (number of independent paths, or, in a lot of cases, number of nesting if if-else as a proxy). If it does, then it's probably sketchy.
3. Are there any common data structures and algorithms that would make this function much easier to follow and more robust? Parsers, trees, stacks / queues, etc.
4. Are there any unused parameters in the function?
5. Are there any unnecessary type casts that can be moved to function arguments?
6. Is the function easily testable without mocking core features (e.g. sql queries, redis, etc.)? If not, can this function be tested as part of an integration test?
7. Does it have any hidden untested dependencies or any values that can be factored out into the arguments instead? Only care about non-trivial dependencies that can actually change or affect the function.
8. Brainstorm 3 better function names and see if the current name is the best, consistent with rest of codebase.

IMPORTANT: you SHOULD NOT refactor out a separate function unless there is a compelling need, such as:
  - the refactored function is used in more than one place
  - the refactored function is easily unit testable while the original function is not AND you can't test it any other way
  - the original function is extremely hard to follow and you resort to putting comments everywhere just to explain it

## Writing Tests Best Practices

When evaluating whether a test you've implemented is good or not, use this checklist:

1. SHOULD parameterize inputs; never embed unexplained literals such as 42 or "foo" directly in the test.
2. SHOULD NOT add a test unless it can fail for a real defect. Trivial asserts (e.g., expect(2).toBe(2)) are forbidden.
3. SHOULD ensure the test description states exactly what the final expect verifies. If the wording and assert don’t align, rename or rewrite.
4. SHOULD compare results to independent, pre-computed expectations or to properties of the domain, never to the function’s output re-used as the oracle.
5. SHOULD follow the same lint, type-safety, and style rules as prod code (prettier, ESLint, strict types).
6. SHOULD express invariants or axioms (e.g., commutativity, idempotence, round-trip) rather than single hard-coded cases whenever practical. Use `fast-check` library e.g.
```
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { getCharacterCount } from './string';

describe('properties', () => {
  test('concatenation functoriality', () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.string(),
        (a, b) =>
          getCharacterCount(a + b) ===
          getCharacterCount(a) + getCharacterCount(b)
      )
    );
  });
});
```

7. Unit tests for a function should be grouped under `describe(functionName, () => ...`.
8. Use `expect.any(...)` when testing for parameters that can be anything (e.g. variable ids).
9. ALWAYS use strong assertions over weaker ones e.g. `expect(x).toEqual(1)` instead of `expect(x).toBeGreaterThanOrEqual(1)`.
10. SHOULD test edge cases, realistic input, unexpected input, and value boundaries.
11. SHOULD NOT test conditions that are caught by the type checker.

---

### 12 - Material React Table Documentation Reference

This project uses **Material React Table v2.13.2**. For quick access to documentation and examples:

#### Official Documentation Links
- **GitHub Repository**: https://github.com/kevinvandy/material-react-table
- **Official Docs Site**: https://www.material-react-table.com
- **Version-specific docs**: https://v2.material-react-table.com (for v2.x)
- **API Reference**: https://www.material-react-table.com/docs/api
- **Examples & Guides**: https://www.material-react-table.com/docs/examples

#### Key Features Available in v2.13.2
- Sorting, filtering, pagination, search
- Row selection and expansion
- Column resizing, ordering, pinning
- Virtualization for large datasets  
- CRUD operations and editing
- Export functionality (CSV, PDF)
- Tree data and sub-rows
- Aggregation and grouping
- Custom toolbar and actions
- Localization support (i18n)
- Material-UI theming integration

#### Quick Reference
- **Basic Usage**: Import `MaterialReactTable` from `'material-react-table'`
- **Hook Usage**: Use `useMaterialReactTable()` for advanced configurations
- **Column Definition**: Use `accessorKey` for data binding and `header` for display names
- **Data Format**: Expects array of objects with consistent structure

---

### 13 - Material UI Documentation Reference

This project uses **Material UI v5.16.7**. For quick access to documentation and examples:

#### Official Documentation Links
- **GitHub Repository**: https://github.com/mui/material-ui
- **Official Docs Site**: https://mui.com/
- **Version-specific docs**: https://v5.mui.com/ (for v5.x)
- **API Reference**: https://mui.com/material-ui/api/
- **Components Guide**: https://mui.com/material-ui/react-checkbox/

#### Key Features Available in v5.16.7
- Complete Material Design system implementation
- Theme customization with `createTheme()` and `styleOverrides`
- Custom icon creation with `createSvgIcon()` utility
- Component overrides via `theme.components.MuiComponent`
- Full TypeScript support and theming
- CSS-in-JS with emotion and styled components
- Comprehensive accessibility support

#### Quick Reference for Custom Icons & Theme Overrides
- **Custom SVG Icons**: Use `createSvgIcon(svgContent, 'IconName')` 
- **Theme Overrides**: Target `theme.components.MuiCheckbox.styleOverrides.root`
- **Default Props**: Use `theme.components.MuiCheckbox.defaultProps` for global defaults
- **Icon Props**: `icon`, `checkedIcon`, `indeterminateIcon` for checkbox states
