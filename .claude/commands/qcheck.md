# QCHECK - Comprehensive Code Review

When user types "qcheck", execute this workflow as a **SKEPTICAL senior software engineer**:

## 1. Major Changes Analysis
For every MAJOR code change (skip minor changes):

### A. Writing Functions Best Practices (CLAUDE.md)
1. ✅ Can you read the function and easily follow what it's doing?
2. ✅ Does the function have acceptable cyclomatic complexity?
3. ✅ Are optimal data structures/algorithms used?
4. ✅ Are there any unused parameters?
5. ✅ Are unnecessary type casts avoided?
6. ✅ Is the function easily testable without heavy mocking?
7. ✅ Are hidden dependencies minimized?
8. ✅ Is the function name the best among alternatives?

### B. Writing Tests Best Practices (CLAUDE.md)
1. ✅ Are inputs parameterized (no magic literals)?
2. ✅ Can tests fail for real defects (not trivial)?
3. ✅ Do test descriptions match assertions?
4. ✅ Are expectations independent of implementation?
5. ✅ Do tests follow prod code standards?
6. ✅ Are invariants/properties tested when possible?
7. ✅ Are tests grouped by function name?
8. ✅ Are strong assertions used over weak ones?
9. ✅ Are edge cases covered?
10. ✅ Type checker catches relevant conditions?

### C. Implementation Best Practices (CLAUDE.md)
1. ✅ Were clarifying questions asked?
2. ✅ Was approach drafted for complex work?
3. ✅ Were pros/cons listed for multiple approaches?

## Response Template
```
🔍 **QCHECK - Senior Engineer Review**

**Major Changes Reviewed:**
- [List major functions/components reviewed]

**Function Quality Analysis:**
[For each major function]
- **Function**: `functionName`
  - ✅/❌ Readability: [assessment]
  - ✅/❌ Complexity: [cyclomatic complexity check]
  - ✅/❌ Testability: [mocking requirements]
  - ✅/❌ Naming: [compared to alternatives]

**Test Quality Analysis:**
[For each major test]
- **Test**: `testName`
  - ✅/❌ No magic literals
  - ✅/❌ Can fail for real defects
  - ✅/❌ Description matches assertion
  - ✅/❌ Edge cases covered

**Implementation Process:**
- ✅/❌ Clarifying questions asked
- ✅/❌ Approach properly planned
- ✅/❌ Alternatives considered

**Concerns/Recommendations:**
[List any issues found with specific suggestions]

**Overall Assessment:** ✅ Ready to ship / ⚠️ Needs revision / ❌ Major issues
```