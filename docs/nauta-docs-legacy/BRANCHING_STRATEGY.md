# Branching Strategy

Git Flow adapted for Nauta project.

---

## 🌿 Branch Types

### **main**
- **Purpose**: Production environment
- **Rules**:
  - ❌ NEVER push directly
  - ❌ NEVER commit directly
  - ✅ Only via PR (hotfix or release)
- **Protected**: Yes

### **develop**
- **Purpose**: Development environment
- **Rules**:
  - ❌ NEVER push directly
  - ❌ NEVER commit directly
  - ✅ Only via PR (feature branches)
- **Protected**: Yes

### **feature/***
- **Purpose**: New features, enhancements
- **Naming**: `feature/NT-XXXX-short-title`
- **Source**: Branch from `develop`
- **Target**: Merge to `develop`
- **Example**: `feature/NT-1234-login-form`

### **hotfix/***
- **Purpose**: Critical production fixes
- **Naming**: `hotfix/NT-XXXX-short-title`
- **Source**: Branch from `main`
- **Target**: Merge to BOTH `main` AND `develop` (2 PRs)
- **Example**: `hotfix/NT-5678-null-check`

---

## 📋 Branching Rules (Enforced by Aurea MCP)

### **Format**:
```
type/NT-XXXX-short-title
```

### **Examples**:
```bash
feature/NT-1234-login-form
feature/NT-5678-user-profile
hotfix/NT-9012-api-timeout
```

### **Validation** (via `aurea.git.create_branch`):
- ✅ Ticket prefix: Must be `NT-`
- ✅ Kebab-case title: `lowercase-with-dashes`
- ✅ Max 4 words in title
- ✅ Duplicate detection: Warns if branch for same ticket exists

---

## 🚀 Workflows

### **Workflow 1: Small Feature (Single Branch)**

**Use when**:
- Small task (<1 hour)
- Single file or component
- No dependencies

**Steps**:
```bash
# 1. Create branch from develop
git checkout develop
git pull origin develop
git checkout -b feature/NT-1234-task-title

# 2. Develop, commit
git add .
git commit -m "feat(scope): message [NT-1234]"

# 3. Push
git push -u origin feature/NT-1234-task-title

# 4. Create PR to develop
# 5. Squash and merge (GitHub)
```

**Result**: 1 branch, 1 PR

---

### **Workflow 2: Large Feature (Feature Branch + Task Branches)**

**Use when**:
- Large story (>2 hours)
- Multiple subtasks
- Multiple PRs for easier review

**Steps**:

**Step 1: Create Feature Branch (release branch)**
```bash
# Branch from develop
git checkout develop
git pull origin develop
git checkout -b feature/NT-1234-story-title
git push -u origin feature/NT-1234-story-title
```

**Step 2: Create Task Branches**
```bash
# Branch from feature branch
git checkout feature/NT-1234-story-title
git checkout -b feature/NT-1234-task-1-title

# Develop, commit
git add .
git commit -m "feat(scope): task 1 [NT-1234]"

# Push
git push -u origin feature/NT-1234-task-1-title

# Create PR: feature/NT-1234-task-1-title → feature/NT-1234-story-title
# Squash and merge
```

**Step 3: Repeat for each task**
```bash
git checkout feature/NT-1234-story-title
git pull origin feature/NT-1234-story-title  # Get merged task 1

git checkout -b feature/NT-1234-task-2-title
# ... develop, commit, push, PR
```

**Step 4: Merge Feature Branch to develop**
```bash
# After all tasks merged to feature branch
# Create PR: feature/NT-1234-story-title → develop
# Squash and merge
```

**Result**:
- 1 feature branch (release branch)
- N task branches (1 per subtask)
- N+1 PRs (tasks → feature, feature → develop)

**Benefits**:
- **Small PRs** = easier review
- **Incremental progress** = merge tasks as done
- **Context optimization** = max context per task
- **Isolated WIP** = develop stays clean

---

### **Workflow 3: Hotfix (Production Bug)**

**Use when**:
- Critical production bug
- Needs immediate fix

**Steps**:
```bash
# 1. Branch from main
git checkout main
git pull origin main
git checkout -b hotfix/NT-5678-critical-bug

# 2. Develop, commit
git add .
git commit -m "fix(scope): critical bug [NT-5678]"

# 3. Push
git push -u origin hotfix/NT-5678-critical-bug

# 4. Create TWO PRs:
#    PR 1: hotfix/NT-5678-critical-bug → main
#    PR 2: hotfix/NT-5678-critical-bug → develop

# 5. Squash and merge BOTH PRs
```

**Why 2 PRs?**
- **PR to main**: Fixes production immediately
- **PR to develop**: Ensures fix is in next release

---

## 🔀 Merge Strategy

### **GitHub Setting**: Squash and Merge

**What happens**:
```bash
# Multiple commits in branch:
feat: add login form
fix: validation
refactor: simplify

# Become single commit in target:
feat(auth): add login form [NT-1234]
```

**Benefits**:
- Clean commit history
- One commit per feature/fix
- Easy to revert if needed

### **Rebase** (Local Only)

**Rule**: Rebase is local workflow choice

```bash
# If you prefer clean local history
git checkout feature/NT-1234-my-task
git rebase develop

# But at PR time, we still squash and merge
```

**Important**:
- ✅ Rebase locally = your choice
- ✅ Squash at PR = enforced by GitHub

---

## 📊 Branching Diagram

```
main (production)
  |
  o─────────────────────────────────────> (hotfix PR)
  |                                       |
  |                                   hotfix/NT-5678
  |                                       |
develop (dev environment)                 |
  |                                       |
  o───────────────────────────────────────┘ (hotfix PR)
  |
  o─────────────────────> (feature PR)
  |                       |
  |               feature/NT-1234-story
  |                       |
  |                       o───> task-1 (PR to feature)
  |                       |
  |                       o───> task-2 (PR to feature)
  |                       |
  |                       o───> task-3 (PR to feature)
  |                       |
```

---

## 🎯 Decision Tree: Which Workflow?

```
Is it a production bug?
├─ YES → Workflow 3 (Hotfix)
└─ NO → Is it a small task (<1 hour, single file)?
    ├─ YES → Workflow 1 (Single Branch)
    └─ NO → Workflow 2 (Feature Branch + Tasks)
```

---

## 🛠️ Practical Examples

### Example 1: Small Feature (Single Branch)

**Ticket**: NT-1234 - Add logout button

**Steps**:
```bash
git checkout develop
git pull origin develop
git checkout -b feature/NT-1234-logout-button

# Develop
cat > src/components/LogoutButton.tsx << EOF
export function LogoutButton() {
  return <button>Logout</button>
}
EOF

git add .
git commit -m "feat(auth): add logout button [NT-1234]"
git push -u origin feature/NT-1234-logout-button

# Create PR: feature/NT-1234-logout-button → develop
# Squash and merge
```

**Result**: 1 branch, 1 commit (after squash), 1 PR

---

### Example 2: Large Feature (Feature Branch + Tasks)

**Ticket**: NT-5678 - User Profile Page (8 hours)

**Subtasks**:
1. ProfileCard component (1h)
2. useUserProfile hook (1h)
3. Profile page integration (2h)
4. Tests + i18n (1h)

**Steps**:

```bash
# Create feature branch
git checkout develop
git pull origin develop
git checkout -b feature/NT-5678-user-profile
git push -u origin feature/NT-5678-user-profile

# Task 1: ProfileCard
git checkout -b feature/NT-5678-profile-card
# ... develop component
git commit -m "feat(profile): add ProfileCard component [NT-5678]"
git push -u origin feature/NT-5678-profile-card
# PR: feature/NT-5678-profile-card → feature/NT-5678-user-profile
# Squash and merge

# Task 2: useUserProfile
git checkout feature/NT-5678-user-profile
git pull origin feature/NT-5678-user-profile
git checkout -b feature/NT-5678-use-user-profile
# ... develop hook
git commit -m "feat(profile): add useUserProfile hook [NT-5678]"
git push -u origin feature/NT-5678-use-user-profile
# PR: feature/NT-5678-use-user-profile → feature/NT-5678-user-profile
# Squash and merge

# Task 3: Profile page
git checkout feature/NT-5678-user-profile
git pull origin feature/NT-5678-user-profile
git checkout -b feature/NT-5678-profile-page
# ... develop page
git commit -m "feat(profile): add profile page [NT-5678]"
git push -u origin feature/NT-5678-profile-page
# PR: feature/NT-5678-profile-page → feature/NT-5678-user-profile
# Squash and merge

# Task 4: Tests + i18n
git checkout feature/NT-5678-user-profile
git pull origin feature/NT-5678-user-profile
git checkout -b feature/NT-5678-tests
# ... write tests, add i18n
git commit -m "test(profile): add tests and i18n [NT-5678]"
git push -u origin feature/NT-5678-tests
# PR: feature/NT-5678-tests → feature/NT-5678-user-profile
# Squash and merge

# Final: Merge feature to develop
# PR: feature/NT-5678-user-profile → develop
# Squash and merge
```

**Result**: 5 branches, 5 PRs, easier review, cleaner context per task

---

### Example 3: Hotfix (Production Bug)

**Ticket**: NT-9012 - Fix null reference error in login

**Steps**:
```bash
git checkout main
git pull origin main
git checkout -b hotfix/NT-9012-null-check

# Fix bug
git add .
git commit -m "fix(auth): add null check in login [NT-9012]"
git push -u origin hotfix/NT-9012-null-check

# Create 2 PRs:
# PR 1: hotfix/NT-9012-null-check → main
# PR 2: hotfix/NT-9012-null-check → develop

# Squash and merge BOTH
```

**Result**: 1 branch, 2 PRs (main + develop)

---

## 🚨 Common Mistakes

### ❌ Pushing directly to develop/main
```bash
# BAD
git checkout develop
git commit -m "fix: something"
git push origin develop  # ❌ REJECTED (protected branch)
```

**Fix**: Always use feature branches + PR

### ❌ Forgetting second PR for hotfix
```bash
# BAD: Only PR to main
hotfix/NT-9012 → main  # ✅ Fixes prod
# ❌ Missing: hotfix/NT-9012 → develop (fix not in next release!)
```

**Fix**: ALWAYS create 2 PRs for hotfixes

### ❌ Creating feature branch from main
```bash
# BAD
git checkout main
git checkout -b feature/NT-1234  # ❌ Wrong source
```

**Fix**: Feature branches from develop, hotfix from main

### ❌ Using wrong naming
```bash
# BAD
git checkout -b my-feature  # ❌ No ticket
git checkout -b NT1234-feature  # ❌ Wrong format
git checkout -b feature/very-long-branch-name-with-many-words  # ❌ Too long
```

**Fix**: `feature/NT-1234-short-title` (max 4 words)

---

## 📋 Checklist Before Creating Branch

- [ ] **Jira ticket exists** (NT-XXXX)
- [ ] **Decided workflow** (single branch or feature branch?)
- [ ] **Correct source**:
  - [ ] Feature → from `develop`
  - [ ] Hotfix → from `main`
- [ ] **Correct naming**: `type/NT-XXXX-short-title`
- [ ] **Pulled latest** (`git pull origin develop/main`)

---

## 📋 Checklist Before Creating PR

- [ ] **Tests pass** (`npm run test`)
- [ ] **Linting passes** (`npm run lint`)
- [ ] **Type check passes** (`npm run type-check`)
- [ ] **Commits follow convention** (`type(scope): message [NT-XXXX]`)
- [ ] **Correct target**:
  - [ ] Feature branch → `develop`
  - [ ] Task branch → feature branch
  - [ ] Hotfix → `main` AND `develop`
- [ ] **PR description clear** (what, why, how)

---

## 🔗 Related Docs

- **Commit conventions**: `docs/CONVENTIONS.md`
- **Discovery workflow**: `.claude/commands/discovery.md`
- **Development guide**: `docs/DEVELOPMENT_GUIDE.md`

---

## 💡 Summary

**Branch Types**:
- `main` = production (never touch)
- `develop` = dev environment (never touch)
- `feature/*` = new features → develop
- `hotfix/*` = critical fixes → main + develop

**Workflows**:
- **Small task** → Single branch → 1 PR
- **Large task** → Feature branch + task branches → N+1 PRs
- **Hotfix** → Single branch → 2 PRs (main + develop)

**Merge Strategy**:
- Squash and merge (GitHub enforced)
- Clean commit history
- Easy to revert

**Golden Rule**: NEVER push directly to develop/main. Always PR.
