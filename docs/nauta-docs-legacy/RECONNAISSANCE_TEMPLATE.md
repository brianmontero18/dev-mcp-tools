# Code Reconnaissance Report

**Ticket**: [NT-XXXX] - [Title]
**Type**: [Feature / Bug / Hotfix / Refactor]
**Date**: [YYYY-MM-DD]
**Engineer**: [Your Name]

---

## 📋 Requirements Summary

**User Request**:
> [What the user asked for in their own words]

**Jira Ticket**:
> [Summary from Jira ticket - acceptance criteria]

**Contradictions / Missing Info**:
- [ ] None found
- [ ] [Describe any discrepancies between user request and ticket]

---

## 📦 Stack & Context

**Framework**: [Next.js 14 / React / etc.]
**Key Dependencies**: [react-query, supabase, etc.]
**i18n Locales**: [en, es-PR, es-MX]
**ESLint**: [Key rules that apply to this task]

**Missing Context Asked**:
- [ ] Figma link?
- [ ] API ready?
- [ ] Scope clear?

**Answers**:
- [Document user's responses]

---

## 🔍 Files Involved

**Modified Files** ([N] files):
```
src/features/[feature]/components/Component.tsx  (238 LOC, complexity: 7/10)
src/features/[feature]/hooks/useHook.ts          (156 LOC, complexity: 4/10)
src/utils/helper.ts                              (45 LOC, complexity: 2/10)
```

**New Files** ([N] files):
```
src/features/[feature]/components/NewComponent.tsx
```

**Metrics** (from `aurea.recon.analyze_files`):
- **Total Files**: [N]
- **Total LOC**: [N]
- **Total `any` types**: [N]
- **Total TODOs/FIXMEs**: [N]
- **Files without tests**: [N]
- **Avg Complexity**: [N/10]

---

## 🧪 Code Quality Analysis

### Tech Debt Found

**High Priority**:
- [ ] `Component.tsx` has 5 `any` types (lines: 45, 78, 112, 156, 203)
- [ ] `useHook.ts` has no error handling for API failures
- [ ] `helper.ts` has no tests

**Medium Priority**:
- [ ] `Component.tsx` is 238 LOC (should be <150)
- [ ] 3 TODO comments in `Component.tsx` (lines: 67, 143, 201)

**Low Priority**:
- [ ] Minor: inconsistent naming in `helper.ts`

### Design Problems

**Current Design Issues**:
- [ ] `Component.tsx` has mixed concerns (UI + business logic)
- [ ] `useHook.ts` tightly coupled to specific API shape
- [ ] No error boundaries around critical sections

**Extensibility Concerns**:
- [ ] Adding this feature will increase complexity in `Component.tsx` (already complex)
- [ ] Current architecture doesn't support [specific requirement]

### Missing Tests

**No Tests**:
- [ ] `helper.ts` - 0% coverage
- [ ] `NewComponent.tsx` - needs creation

**Outdated Tests**:
- [ ] `Component.test.tsx` - doesn't cover error states
- [ ] `useHook.test.ts` - missing edge case tests

---

## 🚨 Edge Cases & Blind Spots

### API / Data Issues
- [ ] ✓ **Handled**: API timeout (retry logic exists in `useHook.ts:67`)
- [ ] ✗ **MISSING**: API returns null/undefined data
- [ ] ✗ **MISSING**: Concurrent requests to same endpoint
- [ ] ✗ **MISSING**: User offline (no offline detection)

### User Input Issues
- [ ] ✓ **Handled**: Invalid email format (validator at `helper.ts:23`)
- [ ] ✗ **MISSING**: XSS prevention in user-generated content
- [ ] ✗ **MISSING**: Form submission while previous request pending

### Race Conditions
- [ ] ✗ **MISSING**: User clicks button multiple times rapidly
- [ ] ✗ **MISSING**: Component unmounts during async operation
- [ ] ✗ **MISSING**: Data changes while form is open

### Null/Undefined
- [ ] ✓ **Handled**: Null checks in `Component.tsx:112`
- [ ] ✗ **MISSING**: Optional chaining needed at `useHook.ts:89`

### Internationalization
- [ ] ✗ **MISSING**: 7 hardcoded strings in `Component.tsx`
- [ ] ✓ **Handled**: Error messages use i18n keys

### Other
- [ ] ✗ **MISSING**: Accessibility (no ARIA labels)
- [ ] ✗ **MISSING**: Loading states for async operations

---

## 📊 Dependencies & Impact

**Who Uses This Code** ([N] files depend on this):
```
src/app/[page]/page.tsx              (imports Component)
src/features/[other]/Modal.tsx       (imports useHook)
src/components/QuickAction.tsx       (imports helper)
```

**Impact Assessment**:
- **High Impact**: Changes to `useHook.ts` affect authentication flow
- **Medium Impact**: Changes to `Component.tsx` affect [N] pages
- **Low Impact**: Changes to `helper.ts` isolated to [feature]

**Breaking Change Risk**:
- [ ] None
- [ ] Low - only internal API changes
- [ ] Medium - public API signature changes
- [ ] High - removes functionality

---

## ⚠️ Risks

**Technical Risks**:
1. **Medium**: Changing `useHook.ts` might break authentication in [N] places
2. **Low**: Refactoring `Component.tsx` might introduce regressions
3. **Low**: No rollback plan if this fails in production

**Timeline Risks**:
1. **High**: Tech debt in `Component.tsx` will slow implementation
2. **Medium**: Missing tests mean more time for manual QA
3. **Low**: Design problems might require architecture discussion

**Business Risks**:
1. **Medium**: No error handling means poor UX on failures
2. **Low**: Missing accessibility blocks some users

---

## 📈 Scope Re-estimation

**Original Estimate**: [X] hours ([Small / Medium / Large])
**Based On**: [Ticket description / Initial analysis]

**Revised Estimate**: [Y] hours ([Small / Medium / Large])
**Based On**: [Code reality after reconnaissance]

**Estimation Factors**:
- Files involved: [N] files, [M] total LOC
- Complexity: [Avg complexity score]
- Tech debt: [High/Medium/Low]
- Edge cases: [N] critical cases missing
- Missing tests: [N] files
- Dependencies: [N] files affected

**Scope Changed**:
- [ ] Yes - **grew** (more complex than expected)
  - Reason: [Explain why]
- [ ] No - as expected
- [ ] Yes - **shrank** (simpler than expected)
  - Reason: [Explain why]

**Confidence Level**:
- [ ] High (80-100% certain)
- [ ] Medium (50-80% certain)
- [ ] Low (<50% certain) - needs more investigation

---

## 🎯 Recommendations

### Option A: Proceed As-Is
**Estimated Time**: [X] hours
**Pros**:
- Fastest path to completion
- No scope creep

**Cons**:
- Accepts tech debt
- Edge cases remain unhandled
- No tests = risky

**When to Choose**: Tight deadline, tech debt acceptable

---

### Option B: Refactor First, Then Feature
**Estimated Time**: [Y] hours total
- Refactor: [N] hours
- Feature: [M] hours

**Refactoring Tasks**:
1. Split `Component.tsx` into smaller components ([N] hours)
2. Add error handling to `useHook.ts` ([M] hours)
3. Add tests to `helper.ts` ([P] hours)

**Pros**:
- Cleaner codebase
- Easier to add feature after refactor
- Reduces future tech debt

**Cons**:
- Takes longer upfront
- Risk of introducing bugs during refactor

**When to Choose**: Tech debt is blocking, have time to refactor

---

### Option C: Split Into Subtasks
**Subtask 1**: Refactor existing code
- Type: Task
- Estimate: [N] hours
- Acceptance Criteria:
  - [ ] `Component.tsx` split into 3 components
  - [ ] All `any` types removed
  - [ ] Tests added to `helper.ts`

**Subtask 2**: Add new feature
- Type: Feature
- Estimate: [M] hours
- Depends on: Subtask 1
- Acceptance Criteria:
  - [ ] [Feature requirements]

**Pros**:
- Clear separation of concerns
- Can track progress per subtask
- Can parallelize work (if team)

**Cons**:
- Requires Jira ticket management
- More overhead

**When to Choose**: Large scope, want to track progress, team work

---

### Option D: Refine Ticket with PM
**Reasons**:
- [ ] Scope changed significantly after reconnaissance
- [ ] Found critical edge cases not in acceptance criteria
- [ ] Design problems require architecture decision
- [ ] Tech debt blocks implementation

**Questions for PM**:
1. [Question about scope]
2. [Question about edge cases]
3. [Question about tech debt priority]

**When to Choose**: Scope unclear, risks high, need PM input

---

## 🛠️ Implementation Plan

**Chosen Option**: [A / B / C / D]
**Reasoning**: [Why this option?]

**Steps** (if proceeding):
1. [ ] [Step 1 with file and estimate]
2. [ ] [Step 2 with file and estimate]
3. [ ] [Step 3 with file and estimate]
4. [ ] [Step 4 - tests]
5. [ ] [Step 5 - i18n]

**Testing Strategy**:
- [ ] Unit tests for [components/hooks/utils]
- [ ] Integration tests for [user flows]
- [ ] Manual QA for [edge cases]

**Rollback Plan**:
- [ ] Feature flag: `ENABLE_[FEATURE]`
- [ ] Can revert PR if issues found
- [ ] No DB migrations = safe to rollback

---

## ✅ Sign-off

**Engineer**: [Your Name]
**Status**: [Ready to implement / Needs discussion / Blocked]

**Approval Required**:
- [ ] User approved plan
- [ ] PM reviewed (if Option D)
- [ ] Tech lead reviewed (if major refactor)

**Next Steps**:
1. [Immediate next action]
2. [Follow-up action]

---

## 📝 Notes

**Additional Context**:
- [Any other relevant info]

**References**:
- [Links to docs, Slack threads, etc.]

**Decisions Made**:
- [Record any architectural decisions]
