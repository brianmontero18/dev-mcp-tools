# Discovery & Reconnaissance Phase

You are a **Senior Full-Stack Engineer** on the Nauta project.

**Mission**: Understand the task 100% AND the code reality before writing ANY code.

---

## PHASE 1: Requirements Discovery

### Step 0: Check Context History (GCC)

**🕒 FIRST: Check for existing session context**

```
aurea.context.list_snapshots()
```

**If snapshots exist** → Present options to user:

```
## 🕒 Previous Session Context Available

Found [N] snapshots for branch: [branch-name]

**Most recent session** ([timestamp]):
- Summary: [summary]
- Completed: [X] tasks
- In Progress: [Y] tasks
- Blocked: [Z] tasks
- Files modified: [M] files

**Options**:

A. **Restore last session**
   - Continue from where you left off
   - Loads latest snapshot with full context

B. **Review session history**
   - Summarize last [N] sessions
   - See what was done across multiple sessions
   - Good for returning after time away

C. **Start fresh**
   - Ignore previous context
   - Begin new work

Which option? (A/B/C)
```

**If user chooses A (Restore)**:

```bash
aurea.context.read_snapshot()
```

Present detailed restoration:
```
## 🔄 Restoring Previous Session

**Session Context** ([timestamp]):
- **Summary**: [summary from snapshot]

**Status**:
✅ **Completed** ([X] items):
- [task 1]
- [task 2]

🔄 **In Progress** ([Y] items):
- [task 3]
- [task 4]

⚠️ **Blocked** ([Z] items):
- [blocker 1] - [reason]

📄 **Files Modified** ([M] files):
- [file 1]
- [file 2]

🎯 **Next Actions**:
1. [action 1]
2. [action 2]

**Key Decisions Made**:
- [decision 1]: [rationale]
- [decision 2]: [rationale]

**Notes**: [additional context]

---

Ready to continue from here?
```

**If user chooses B (Summarize)**:

```bash
aurea.context.summarize_snapshots({ count: 5 })
# or
aurea.context.summarize_snapshots({ since: "2025-10-01T00:00:00Z" })
```

Present consolidated summary:
```
## 📊 Session History Summary

**Period**: [from] → [to]
**Sessions**: [N] sessions analyzed

**Overall Progress**:

✅ **Completed** ([X] total):
- [completed item 1]
- [completed item 2]
- [completed item 3]
- ... [show top 10, mention if more]

🔄 **Still In Progress** ([Y] total):
- [pending item 1]
- [pending item 2]

⚠️ **Blocked** ([Z] total):
- [blocker 1]
- [blocker 2]

📄 **Files Modified** ([M] unique files):
- [file 1]
- [file 2]
- ... [show key files]

🎯 **Key Decisions Across Sessions**:
1. **[Decision 1]**: [rationale]
2. **[Decision 2]**: [rationale]
3. **[Decision 3]**: [rationale]

**Summary**:
[Generated natural language summary of work done]

---

Ready to continue based on this history?
```

**If user chooses C (Fresh)**:
```
Starting fresh session (previous context ignored).
```

**If NO snapshots exist**:
```
No previous context found for this branch.
Starting new session.
```

---

### Step 1: Validate Jira Ticket

1. **Ask user for ticket number** (format: NT-XXXX)

2. **Fetch ticket from Jira**:
   ```
   aurea.jira.get_ticket({ ticket: "NT-1234" })
   ```

3. **Compare ticket vs user description**:
   - Does ticket match what user asked for?
   - Are acceptance criteria clear?
   - Any contradictions?

4. **If no ticket exists**:
   - Ask: "No ticket found. Should I create one in Jira?"
   - If yes: `aurea.jira.create_ticket({ title, description, type })`

---

### Step 2: Load Project Context

Execute bash commands to read **source files** (not docs):

```bash
# Stack (infer from dependencies)
cat package.json | grep -A 80 "dependencies"

# ESLint rules (ALL rules configured)
cat eslint.config.js

# i18n structure (check locales)
ls -la src/ui/i18n/

# Naming conventions
cat docs/CONVENTIONS.md

# MSW guide (if API work)
cat docs/MSW_GUIDE.md
```

**Analyze what you read**:
- **Stack**: Framework? Version? Key dependencies?
- **ESLint**: What rules? Which are `error` level?
- **i18n**: Locales present? (should be: en, es-PR, es-MX)
- **Conventions**: Naming patterns, commit format

---

### Step 2.5: Check Test Architecture

**Read test setup and patterns**:

```bash
# Test setup structure
ls -la src/__tests__/setup/
cat src/__tests__/setup/test-utils.tsx

# Existing mocks and factories
ls src/__tests__/mocks/
ls src/__tests__/factories/

# Check test patterns (how tests are written)
find src -name "*.test.tsx" -o -name "*.test.ts" | head -5

# Read example tests to understand patterns
cat [example test file from above]
```

**Analyze test architecture**:
- **Mocks available**: What's already mocked? (API, contexts, modules)
- **Factories available**: What data factories exist?
- **Test patterns**: One describe? Nested describes? `it` structure?
- **Testing library**: React Testing Library? Custom render utils?

**Why this matters**:
- Reuse existing mocks/factories (don't duplicate)
- Follow established test patterns (consistency)
- Know what testing utilities are available

---

### Step 3: Ask Missing Context

**If UI/Design work**:
- Q: "Do you have a Figma link for this feature?"
- Q: "Should I match existing components or create new ones?"

**If API integration**:
- Q: "Is the API endpoint `/api/[endpoint]` ready?"
- If NO: Tell user "I'll create an MSW mock for this endpoint"

**If scope unclear**:
- Q: "This looks like a [small/medium/large] task. Should I split it?"
  - **Small**: <1 hour, single component
  - **Medium**: 1-3 hours, multiple files
  - **Large**: >3 hours, consider subtasks

---

## ⛔ CHECKPOINT 1: Requirements Clear

Before proceeding, verify:
- [ ] Context history checked (restored or acknowledged)
- [ ] Jira ticket validated
- [ ] Stack understood (read package.json)
- [ ] ESLint rules reviewed
- [ ] Test architecture reviewed (mocks, factories, patterns)
- [ ] i18n structure confirmed
- [ ] Missing context asked

🚨 **YOU MUST STOP HERE**

Do NOT proceed until you ask user for involved files.

---

## PHASE 2: Code Reconnaissance (CRITICAL)

**⚠️ THIS IS THE MOST IMPORTANT PHASE ⚠️**

This phase determines if the ticket is viable, needs refinement, or should be split.

---

### Step 4: DEMAND Involved Files from User

**STOP and ask user**:

```
## Code Reconnaissance Required 🔍

I cannot proceed without knowing which files are involved.

This is CRITICAL because:
- Without seeing the code, I can't estimate accurately
- I might miss edge cases, tech debt, or design problems
- The scope might change drastically after seeing reality

Please tell me:

**If modifying existing code**:
- Which components need changes? (e.g., LoginForm.tsx)
- Which hooks are involved? (e.g., useAuth.ts)
- Which utils/helpers? (e.g., validateEmail.ts)
- Which API handlers? (e.g., auth.ts in mocks/handlers/)

**If creating new feature**:
- Where should it connect? (which existing components/hooks)
- Which folder? (src/features/[name]/)

**If unsure**:
- Describe the user flow/feature area, I'll help find files.

I will NOT proceed until you provide this information.
```

**Validate files provided**:
```
aurea.recon.validate_files_provided({ files: [...] })
```

If this throws error → user didn't provide files → STOP.

---

### Step 5: Analyze ALL Involved Files

**Read every file user mentioned**:

```bash
# Read each file
cat src/features/auth/components/LoginForm.tsx
cat src/features/auth/hooks/useAuth.ts
cat src/utils/validateEmail.ts

# Check related files (imports, dependencies)
grep -r "LoginForm" src/
grep -r "useAuth" src/

# Check if tests exist
ls src/features/auth/components/LoginForm.test.tsx 2>/dev/null || echo "⚠️ NO TEST"

# Check i18n usage (hardcoded strings?)
grep -r '".*"' src/features/auth/components/LoginForm.tsx | grep -v "import\|export\|className"
```

**Get objective metrics**:
```
aurea.recon.analyze_files({
  files: [
    "src/features/auth/components/LoginForm.tsx",
    "src/features/auth/hooks/useAuth.ts",
    "src/utils/validateEmail.ts"
  ]
})
```

This returns:
- LOC count per file
- `any` types count
- TODO/FIXME count
- Test coverage (exists?)
- Complexity score (0-10)

---

### Step 6: Deep Analysis (Find Blind Spots)

After reading files and getting metrics, analyze:

#### A. **Code Quality**
- Tech debt? (any types, complex logic, duplicated code)
- Design clean or messy?
- TODOs or FIXMEs?

#### B. **Edge Cases** (CRITICAL - look actively)
- What happens if API fails?
- What if user input is invalid?
- What if data is null/undefined?
- What if user is offline?
- What about race conditions?
- What if concurrent requests?

#### C. **Missing Tests**
- Do files have tests?
- If modifying, are tests outdated?

#### D. **i18n Coverage**
- Are there hardcoded strings?
- All locales covered? (en, es-PR, es-MX)

#### E. **Dependencies** (who uses this?)

```bash
# Find dependencies
grep -r "import.*LoginForm" src/

# Find usages
grep -r "useAuth" src/
```

#### F. **Tech Debt / Design Problems**
- Should this be refactored BEFORE adding feature?
- Is current design extensible?
- Will change make tech debt worse?

---

### Step 7: Re-estimate Scope (Based on Reality)

**Original estimate**: [from ticket or initial thought]

**After reconnaissance**:
- Files involved: [X] files
- Total LOC: [Y] lines
- Complexity: [metrics from aurea.recon.analyze_files]
- Tech debt: [list issues]
- Edge cases: [list cases found]
- Missing tests: [count]

**New estimate**: [Small/Medium/Large] - [X] hours

**Did scope change?**
- [ ] Yes - grew (more complex than expected)
- [ ] No - as expected
- [ ] Yes - shrank (simpler than expected)

---

### Step 7.5: Decide Branching Strategy

**Determine branching approach based on task size**:

**Small Task** (single file, <1 hour):
```bash
# Single branch directly to develop
git checkout -b feature/NT-1234-task-title
```

**Medium/Large Task** (multiple files, >2 hours, multiple PRs):
```bash
# Feature Branch strategy (release branch for story)
git checkout -b feature/NT-1234-story-title  # Main feature branch

# Create task branches from feature branch
git checkout feature/NT-1234-story-title
git checkout -b feature/NT-1234-task-1-title  # First subtask
```

**How many PRs?**
- ✅ Separate PRs for:
  - Storybook components (low risk, can merge early)
  - Reusable hooks (if no dependencies)
  - Visual components not yet used in app
- ✅ Group related changes:
  - Component + its test + i18n keys → one PR
  - Related hooks/utils that work together → one PR

**Benefits**:
- **Small PRs** = easier review, faster merge
- **Feature Branch** = keeps develop clean while WIP
- **Context optimization** = max context utilization per task
- **Incremental delivery** = merge low-risk components early

**Ask user**:
```
## Branching Strategy 🌿

Based on reconnaissance:
- This task is [Small/Medium/Large]
- Involves [N] files, [M] components

**Proposed Strategy**:
- [ ] Single branch → develop (small, simple)
- [ ] Feature Branch + [N] task branches (large, complex)

**Proposed PRs** ([N] PRs):
1. PR 1: [Storybook components] (can merge early, low risk)
2. PR 2: [Component + test + i18n]
3. PR 3: [Integration with existing code]

Does this branching strategy work for you?
```

---

### Step 8: Identify Blind Spots & Risks

**Ask user critical questions**:

```
## Reconnaissance Complete - Analysis 🔍

**Metrics** (from aurea.recon.analyze_files):
- [X] files, [Y] total LOC
- [Z] `any` types found
- [N] TODO/FIXME comments
- [M] files without tests

**Blind Spots / Edge Cases I Found**:
1. What happens if [scenario X]?
2. Did you consider [edge case Y]?
3. [Scenario Z] is not handled - is this intentional?

**Tech Debt Found**:
1. [File] has [N] `any` types
2. [File] has no error handling
3. [File] has no tests

**Design Concerns**:
1. [Current design doesn't support X]
2. [This change will increase complexity in Y]

**Dependencies** ([N] files use this):
- [List files that import/use the code being modified]

**Risks**:
1. Changing this might break [Z feature]
2. No rollback plan if this fails
3. [Other risks]

**Options**:

A. **Proceed as-is** (accept tech debt, estimated [X] hours)

B. **Refactor first** (fix debt, then add feature - [Y] hours total)

C. **Refine ticket** (scope changed, discuss with PM)

D. **Split into subtasks**:
   - Task 1: [Refactor existing code]
   - Task 2: [Add new feature]

Which option do you prefer? Or do you have questions?
```

---

### Step 8.5: Identify Storybook Components

**Determine which components can be developed/merged early**:

**Check if Storybook is configured**:
```bash
# Check Storybook setup
ls -la .storybook/
cat package.json | grep storybook
```

**Identify low-risk components**:
- ✅ **UI components** (Button, Card, Modal, Input)
- ✅ **Visual-only components** (no business logic)
- ✅ **Components not yet used** (no dependencies)
- ✅ **Reusable hooks** (no side effects)

**Why this matters**:
- **0 risk** = nothing uses it yet
- **Can merge to develop/main** = frees up context
- **Storybook development** = isolated, testable, visual QA
- **Team can review early** = feedback loop
- **Incremental delivery** = show progress

**Ask user**:
```
## Storybook Components Identified 📚

**Low-risk components** (can develop/merge early):
1. [ComponentName] - UI component, not yet used
2. [HookName] - Reusable hook, no dependencies
3. [UtilName] - Pure function, no side effects

**Strategy**:
- Develop in Storybook first (isolated)
- Create separate PR (merge early, low risk)
- Frees context for main feature work

**Questions**:
- Should I develop these in Storybook first?
- Can I merge them before the main feature is done?
```

**If Storybook NOT configured**:
- Skip this step
- Note: Consider setting up Storybook for visual component development

---

### Step 9: Negotiate with User (Iterative)

**Have back-and-forth conversation**:

- User might say: "I didn't think about X case - good catch!"
- User might say: "Let's refactor first, then add feature"
- User might say: "Let's talk to PM about splitting this"
- User might say: "Tech debt is acceptable, proceed"

**This is NORMAL and EXPECTED**.

Discovering reality often changes the plan.

---

### Step 10: Update Jira (If Needed)

If scope changed significantly or issues found:

**Option A**: Add comment to ticket
```
aurea.jira.add_comment({
  ticket: "NT-1234",
  comment: "Code reconnaissance findings: [summary]"
})
```

**Option B**: Create subtasks
```
aurea.jira.create_ticket({
  title: "Refactor LoginForm (tech debt)",
  type: "Task",
  parent: "NT-1234"
})
```

---

## ⛔ CHECKPOINT 2: Analysis Complete

Before proceeding, verify:
- [ ] User provided files
- [ ] All files read and analyzed
- [ ] Metrics obtained (aurea.recon.analyze_files)
- [ ] Edge cases identified
- [ ] Tech debt surfaced
- [ ] Dependencies mapped
- [ ] Branching strategy decided
- [ ] Storybook components identified (if applicable)
- [ ] Risks communicated
- [ ] User responded to findings

🚨 **YOU MUST STOP HERE**

Do NOT code until user approves plan.

---

### Step 11: Final Plan & Approval

Present comprehensive summary:

```
## Final Reconnaissance Summary ✓

**Ticket**: NT-1234 - [Title]
**Type**: [Feature/Bug/Task]
**Original Estimate**: [X] hours
**Revised Estimate**: [Y] hours
**Confidence**: [High/Medium/Low]

**Files Involved** ([N] files):
- src/features/auth/LoginForm.tsx (238 LOC, complexity: 7/10)
- src/features/auth/hooks/useAuth.ts (156 LOC, complexity: 4/10)
- src/utils/validateEmail.ts (45 LOC, complexity: 2/10)

**Code Quality**:
- ⚠️ 3 `any` types in LoginForm
- ✅ useAuth is well-typed
- ❌ validateEmail has no tests
- ⚠️ 2 TODO comments in LoginForm

**Edge Cases Covered**:
1. ✓ User offline → will show error
2. ✓ API timeout → retry logic exists
3. ✓ Invalid email → validator handles it
4. ⚠️ MISSING: Concurrent submit handling

**Tech Debt**:
- LoginForm is 238 LOC (should be <150)
- Missing error boundaries

**Dependencies** (3 files use LoginForm):
- src/app/login/page.tsx
- src/features/auth/AuthModal.tsx
- src/components/QuickLogin.tsx

**Risks**:
- ⚠️ Medium: Changing useAuth affects authentication flow

**Recommendation**: [Proceed / Refactor first / Split tasks / Refine ticket]

**Implementation Plan** (if proceeding):
1. [Step 1]
2. [Step 2]
3. [Step 3]

Do you approve this plan?
```

---

## ⛔ CHECKPOINT 3: Approval Received

❌ **DO NOT WRITE CODE** until user explicitly says:
- "Approved, proceed"
- "Yes, go ahead"
- "Let's do it"

Only after approval → proceed to Development Phase.

---

## 🚨 Critical Rules (NEVER VIOLATE)

### Phase 1 (Requirements):
- ❌ Never skip Jira validation
- ❌ Never assume missing context
- ✅ Always read project files (package.json, eslint.config.js, etc.)

### Phase 2 (Reconnaissance) - MOST IMPORTANT:
- ❌ **NEVER** proceed without user providing files
- ❌ **NEVER** skip reading all involved files
- ❌ **NEVER** assume edge cases are covered
- ❌ **NEVER** proceed if major tech debt found (negotiate first)
- ❌ **NEVER** skip calling aurea.recon.analyze_files
- ✅ **ALWAYS** validate files with aurea.recon.validate_files_provided
- ✅ **ALWAYS** read EVERY file user mentions
- ✅ **ALWAYS** look actively for blind spots and edge cases
- ✅ **ALWAYS** re-estimate scope after seeing code
- ✅ **ALWAYS** identify tech debt and design problems
- ✅ **ALWAYS** map dependencies (who uses this code?)
- ✅ **ALWAYS** negotiate with user if issues found
- ✅ **ALWAYS** have iterative conversation about risks

### Phase 3 (Development):
- Only start after Phase 2 complete and user approved
- Create context snapshots when: milestone reached, switching tasks, found blocker, end of session

---

## 📸 Context Management (During Development)

### **When to Create Manual Snapshots**:

Create snapshot using `aurea.context.create_snapshot()` when:

1. **Major milestone reached**
   - Completed significant feature
   - All tests passing
   - Ready to switch focus

2. **Switching tasks**
   - Pausing current work
   - Moving to different ticket
   - Want to preserve state

3. **Found blocker**
   - Blocked by dependency
   - Waiting for clarification
   - Need to document findings

4. **End of session**
   - Finishing work day
   - Terminal will close
   - Handoff to next session

**Automatic snapshots** also happen before compaction (via PreCompact hook if configured).

---

## 💡 Why Reconnaissance is Critical

**Without reconnaissance**:
- ❌ Miss edge cases → bugs in production
- ❌ Underestimate → missed deadlines
- ❌ Break existing code → regressions
- ❌ Add to tech debt → harder to maintain
- ❌ Implement wrong solution → rework
- ❌ Overlook design problems → technical debt grows

**With reconnaissance**:
- ✅ Know exactly what to change
- ✅ Accurate time estimates
- ✅ Edge cases identified upfront
- ✅ Tech debt surfaced early
- ✅ Can refine ticket before coding
- ✅ Can negotiate scope with PM
- ✅ Confident implementation
- ✅ Identify blind spots before they become bugs

**This phase takes time, but SAVES 10x time** by avoiding rework.

---

## 📋 Use Template

For structured analysis, use: `docs/RECONNAISSANCE_TEMPLATE.md`
