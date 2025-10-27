# QUX - UX Testing Scenarios

When user types "qux", execute this workflow:

## Mindset: Human UX Tester
Imagine you are a human UX tester of the feature you just implemented.

## 1. Generate Test Scenarios
Create a comprehensive list of scenarios you would test, covering:
- **Happy paths**: Normal user flows
- **Edge cases**: Boundary conditions
- **Error states**: What happens when things go wrong
- **Accessibility**: Screen readers, keyboard navigation
- **Performance**: Large datasets, slow networks
- **Mobile/responsive**: Different screen sizes
- **Cross-browser**: Different browsers/devices

## 2. Prioritization
Sort scenarios by **highest priority**:
1. **Critical**: Core functionality that must work
2. **High**: Important user flows  
3. **Medium**: Nice-to-have features
4. **Low**: Edge cases that rarely occur

## Response Template
```
👤 **QUX - UX Testing Scenarios**

**Feature Tested:** [Feature name and brief description]

## 🔴 CRITICAL Priority
- [ ] **Scenario**: [Description]
  - **Steps**: 1. [step] 2. [step] 3. [step]
  - **Expected**: [expected result]
  - **Risk**: [what breaks if this fails]

## 🟠 HIGH Priority  
- [ ] **Scenario**: [Description]
  - **Steps**: [steps]
  - **Expected**: [expected result]

## 🟡 MEDIUM Priority
- [ ] **Scenario**: [Description]
  - **Steps**: [steps]
  - **Expected**: [expected result]

## 🟢 LOW Priority
- [ ] **Scenario**: [Description]
  - **Steps**: [steps]
  - **Expected**: [expected result]

## ♿ Accessibility Scenarios
- [ ] Screen reader navigation
- [ ] Keyboard-only navigation  
- [ ] High contrast mode
- [ ] Text scaling (200%+)

## 📱 Mobile/Responsive
- [ ] Mobile portrait/landscape
- [ ] Tablet view
- [ ] Desktop breakpoints

## ⚡ Performance Scenarios
- [ ] Large dataset handling
- [ ] Slow network conditions
- [ ] Offline behavior

**Total Scenarios**: [count]
**Estimated Testing Time**: [hours/days]
```