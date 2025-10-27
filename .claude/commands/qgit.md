# QGIT - Git Workflow Automation

When user types "qgit", execute this workflow:

## 1. Git Operations
- ✅ Add all changes to staging: `git add .`
- ✅ Create commit with proper message
- ✅ Push to remote branch

## 2. Commit Message Rules (Conventional Commits)
- ✅ **Format**: `<type>[optional scope]: <description>`
- ✅ **NO Claude/Anthropic references**
- ✅ **Types**: 
  - `feat:` - new feature (MINOR version)
  - `fix:` - bug patch (PATCH version)  
  - `BREAKING CHANGE:` - breaking API change (MAJOR version)
  - `build:`, `chore:`, `ci:`, `docs:`, `style:`, `refactor:`, `perf:`, `test:`

## 3. Execution Commands
```bash
# Stage all changes
git add .

# Create commit
git commit -m "type(scope): description

Optional body explaining the changes.

Optional footer with breaking changes or issue refs."

# Push to remote
git push origin [current-branch]
```

## 4. Commit Message Examples
```
feat: add user authentication system
fix: resolve login validation error  
docs: update API documentation
refactor: simplify data processing logic
test: add unit tests for user service
chore: update dependencies
```

## Response Template
```
📤 **QGIT - Git Workflow Complete**

**Changes Staged:**
- [List modified/added files]

**Commit Message:**
```
[type](scope): [description]

[Optional body explaining changes]
```

**Git Operations:**
- ✅ `git add .` - All changes staged
- ✅ `git commit -m "..."` - Commit created
- ✅ `git push origin [branch]` - Pushed to remote

**Commit Hash**: [commit-hash]
**Branch**: [branch-name]
**Remote URL**: [repo-url]

Ready for PR creation or next development cycle.
```