# QPLAN - Codebase Analysis & Planning

When user types "qplan", execute this workflow:

## 1. Codebase Analysis
- 🔍 Analyze similar parts of the codebase
- 📋 Review existing patterns and conventions
- 🧩 Identify reusable components/utilities
- 📐 Check architectural consistency

## 2. Plan Validation
Determine whether your plan:
- ✅ **Consistency**: Follows existing codebase patterns
- ✅ **Minimal changes**: Introduces least possible modifications  
- ✅ **Code reuse**: Leverages existing functions/components
- ✅ **Architecture**: Maintains current system design

## 3. Tools to Use
- `Grep` - Find similar implementations
- `Glob` - Locate related files
- `Read` - Study existing code patterns

## Response Template
```
📋 **QPLAN - Codebase Analysis Complete**

**Similar Implementations Found:**
- [List similar features/patterns found]

**Existing Components to Reuse:**
- [List reusable utilities/components]

**Plan Consistency Check:**
- ✅ Consistent with codebase: [explanation]  
- ✅ Minimal changes: [what will be modified]
- ✅ Code reuse: [what existing code will be leveraged]
- ✅ Architecture: [how it fits current design]

**Implementation Plan:**
1. [Step 1]
2. [Step 2] 
3. [Step 3]

**Files to Modify/Create:**
- [List files with brief description of changes]
```