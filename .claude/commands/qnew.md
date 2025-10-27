# QNEW - New Feature/Task Setup

When user types "qnew", execute this workflow:

## 1. Best Practices Review
- ✅ Read and understand ALL best practices in CLAUDE.md
- ✅ Confirm understanding of:
  - Implementation Best Practices (BP-1 to BP-3)
  - Coding standards (C-1 to C-9) 
  - Testing requirements (T-1 to T-5)
  - Git conventions (GH-1 to GH-2)
  - Security protocols (SEC-1 to SEC-11)
  - GCC context management (GCC-1 to GCC-11)

## 2. Task Setup
- Ask clarifying questions about the feature/task
- Understand requirements completely before coding
- Draft approach if complex work is involved
- List pros/cons if multiple approaches exist

## Response Template
```
🆕 **QNEW - Starting New Task**

**Understanding Requirements:**
- [Ask clarifying questions here]

**Best Practices Confirmed:**
- ✅ TDD: scaffold stub → write failing test → implement
- ✅ Use existing domain vocabulary for naming
- ✅ Branded types for IDs
- ✅ Type-only imports with `import type`
- ✅ Colocated tests in same directory
- ✅ Conventional commits format

**Proposed Approach:**
[Draft approach here if complex]

Ready to proceed with implementation following all established patterns.
```