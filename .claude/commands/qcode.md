# QCODE - Implementation Execution

When user types "qcode", execute this workflow:

## 1. Implementation
- 🔨 Implement the planned solution
- 📝 Follow TDD: scaffold stub → write failing test → implement
- 🎯 Use existing domain vocabulary for consistency
- 🏷️ Apply branded types for IDs

## 2. Testing
- ✅ Create/update tests for new functionality
- ✅ Run tests to ensure they pass
- ✅ Verify no existing tests are broken

## 3. Code Quality
- ✅ Run `prettier` on newly created files
- ✅ Run `turbo typecheck lint` for type checking and linting
- ✅ Fix any formatting/linting issues

## 4. Execution Commands
```bash
# Run tests
npm test

# Format code  
prettier --write [files]

# Type check and lint
turbo typecheck lint
```

## Response Template
```
⚡ **QCODE - Implementation Complete**

**Files Created/Modified:**
- [List files with changes]

**Tests Status:**
- ✅ New tests created and passing
- ✅ Existing tests still passing
- ✅ Test coverage: [coverage info]

**Code Quality:**
- ✅ Prettier formatting applied
- ✅ TypeScript compilation successful  
- ✅ Linting passed
- ✅ No style violations

**Implementation Summary:**
[Brief description of what was implemented]

Ready for code review (qcheck) or next steps.
```