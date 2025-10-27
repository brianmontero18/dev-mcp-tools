# Development Guide

**Philosophy**: Keep It Simple, Stupid (KISS). Less is more. Senior engineering means efficient, surgical code.

---

## 🎯 Core Principles

### 1. **KISS** (Keep It Simple, Stupid)
- Simple > Clever
- Direct > Abstract
- Readable > Compact

**Example**:
```typescript
// ❌ BAD (too clever)
const isValid = !!(user?.email?.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/))

// ✅ GOOD (simple, clear)
const isValid = validateEmail(user?.email)
```

### 2. **YAGNI** (You Aren't Gonna Need It)
- Build what's needed NOW
- No "future-proofing"
- No premature abstraction

**Example**:
```typescript
// ❌ BAD (over-engineered)
interface UserRepository {
  findById(id: string): Promise<User>
  findByEmail(email: string): Promise<User>
  findAll(): Promise<User[]>
  // ... 10 more methods we don't use
}

// ✅ GOOD (only what's needed)
async function getUserById(id: string): Promise<User> {
  return await db.users.findUnique({ where: { id } })
}
```

### 3. **DRY** (Don't Repeat Yourself)
- Duplication after 3rd time
- Not before
- Abstractions when patterns emerge

**Example**:
```typescript
// ❌ BAD (premature abstraction after 1 use)
const createDataFetcher = <T>(endpoint: string) => async () => {
  return await fetch(endpoint).then(r => r.json() as T)
}

// ✅ GOOD (wait for pattern to emerge)
const users = await fetch('/api/users').then(r => r.json())
// ... if we do this 3 times, THEN extract
```

---

## 🧪 TDD (Test-Driven Development)

### **Rule**: TDD ONLY for NEW code

**When to write tests FIRST**:
- ✅ New component (doesn't exist)
- ✅ New hook (doesn't exist)
- ✅ New util (doesn't exist)

**When NOT to write tests first**:
- ❌ Existing code (too coupled, tech debt)
- ❌ Refactoring existing code (fix code, then tests)
- ❌ Prototypes (throwaway code)

---

## 📝 Test Patterns

### **Structure**: One `describe`, multiple `it`

**✅ GOOD**:
```typescript
describe('LoginForm', () => {
  it('renders email and password inputs', () => {})
  it('shows error for invalid email', () => {})
  it('calls onSubmit with form data', () => {})
  it('disables submit button while loading', () => {})
})
```

**❌ BAD** (nested describes):
```typescript
describe('LoginForm', () => {
  describe('when user is logged out', () => {
    describe('and form is valid', () => {
      it('submits form', () => {})
    })
  })
})
```

### **Focus**: User/Consumer behavior (NOT implementation)

**✅ GOOD** (user perspective):
```typescript
it('shows error message when login fails', () => {
  // Arrange: user enters wrong credentials
  // Act: user clicks submit
  // Assert: error message appears
})
```

**❌ BAD** (implementation details):
```typescript
it('calls setError with correct error object', () => {
  // Testing internal state, not user behavior
})
```

### **Reuse**: Check existing mocks/factories FIRST

Before creating mocks, check:
```bash
# Check existing mocks
ls src/__tests__/mocks/

# Check existing factories
ls src/__tests__/factories/

# Read setup utilities
cat src/__tests__/setup/test-utils.tsx
```

**Example**:
```typescript
// ✅ GOOD (reuse existing factory)
import { userFactory } from '@/__tests__/factories/user'

const mockUser = userFactory({ role: 'admin' })
```

```typescript
// ❌ BAD (duplicate factory)
const mockUser = {
  id: '123',
  email: 'test@example.com',
  name: 'Test User',
  // ... duplicating what already exists
}
```

---

## 🎨 Code Quality

### **No `any` types** (unless truly necessary)

**❌ BAD**:
```typescript
function handleData(data: any) {
  return data.value
}
```

**✅ GOOD**:
```typescript
function handleData(data: { value: string }) {
  return data.value
}
```

**✅ ACCEPTABLE** (third-party with poor types):
```typescript
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function legacyAPICall(params: any) {
  // Legacy API with no types
}
```

### **Minimize comments** (code should be self-documenting)

**❌ BAD**:
```typescript
// Get the user by ID
function getUserById(id: string) {
  // Call the database
  return db.user.findUnique({ where: { id } })
}
```

**✅ GOOD** (self-documenting):
```typescript
function getUserById(id: string) {
  return db.user.findUnique({ where: { id } })
}
```

**✅ ACCEPTABLE** (complex logic):
```typescript
// Jira API requires ISO 8601 with timezone offset
// but returns UTC without 'Z' suffix - we normalize here
function normalizeJiraDate(date: string): string {
  return date.endsWith('Z') ? date : `${date}Z`
}
```

### **No `console.log`** (use proper logging or remove)

**❌ BAD**:
```typescript
console.log('User logged in:', user)
console.log('Fetching data...')
```

**✅ GOOD**:
```typescript
// Remove console.logs before committing
// OR use proper logging (if configured)
logger.info('User logged in', { userId: user.id })
```

### **No excessive logging in code** (only for debugging, remove after)

**Principle**: Code should speak through execution, not console noise.

---

## 📦 Storybook Strategy

### **When to use Storybook**:
- ✅ UI components (Button, Card, Modal)
- ✅ Visual components (no business logic)
- ✅ Reusable components (design system)

### **Benefits**:
- **Isolated development** (no app context)
- **Visual QA** (see all states)
- **Can merge early** (low risk, nothing uses it yet)
- **Team review** (designers can see it)

### **Process**:
1. Develop component in Storybook first
2. Write tests
3. Create PR (merge to develop/main even if not used yet)
4. Use component in feature later

**Example Story**:
```typescript
// Button.stories.tsx
import type { Meta, StoryObj } from '@storybook/react'
import { Button } from './Button'

const meta: Meta<typeof Button> = {
  component: Button,
  title: 'UI/Button',
}

export default meta
type Story = StoryObj<typeof Button>

export const Primary: Story = {
  args: {
    children: 'Click me',
    variant: 'primary',
  },
}

export const Disabled: Story = {
  args: {
    children: 'Disabled',
    disabled: true,
  },
}
```

**Why this works**:
- **0 risk**: Component not used yet = can't break anything
- **Frees context**: Merge early, move on
- **Incremental delivery**: Show progress

---

## 🚀 Development Workflow

### **1. Start with TDD** (if new code)

```bash
# 1. Write test first
touch src/components/NewComponent.test.tsx

# 2. Write failing test
# 3. Write minimal code to pass
# 4. Refactor if needed
```

### **2. Follow existing patterns**

```bash
# Check how similar code is written
find src -name "*Button*"
cat src/components/Button.tsx

# Check test patterns
find src -name "*.test.tsx" | head -3
cat src/components/Button.test.tsx
```

### **3. Keep tasks SHORT**

**Small task** (<1 hour):
- Single file
- Single PR
- Quick review

**Large task** (>2 hours):
- Split into subtasks
- Feature Branch + Task branches
- Multiple PRs

**Example**:
```
Story: Add user profile page (8 hours)

Split into:
- Task 1: ProfileCard component (1 hour) → PR 1
- Task 2: useUserProfile hook (1 hour) → PR 2
- Task 3: Profile page + integration (2 hours) → PR 3
- Task 4: Tests + i18n (1 hour) → PR 4
```

### **4. Think: "I pay for every line"**

Before writing code, ask:
- Is this line necessary?
- Can it be simpler?
- Does it already exist?

**Mental model**: Every line costs money. Minimize cost.

---

## 🛠️ Practical Examples

### Example 1: New Component (TDD)

**Step 1: Write test first**
```typescript
// LoginButton.test.tsx
import { render, screen, userEvent } from '@testing-library/react'
import { LoginButton } from './LoginButton'

describe('LoginButton', () => {
  it('renders button with text', () => {
    render(<LoginButton />)
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument()
  })

  it('calls onClick when clicked', async () => {
    const handleClick = vi.fn()
    render(<LoginButton onClick={handleClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(handleClick).toHaveBeenCalledOnce()
  })
})
```

**Step 2: Write component**
```typescript
// LoginButton.tsx
interface LoginButtonProps {
  onClick?: () => void
}

export function LoginButton({ onClick }: LoginButtonProps) {
  return <button onClick={onClick}>Log in</button>
}
```

**Step 3: Refactor if needed**
```typescript
// Add i18n, styling, etc.
import { useTranslation } from 'react-i18next'

export function LoginButton({ onClick }: LoginButtonProps) {
  const { t } = useTranslation()
  return (
    <button onClick={onClick} className="btn-primary">
      {t('auth.login.button')}
    </button>
  )
}
```

### Example 2: Reuse Existing Patterns

**Check existing code**:
```bash
# Find similar components
find src -name "*Form*.tsx"

# Read existing form
cat src/features/auth/LoginForm.tsx
```

**Copy pattern**:
```typescript
// Follow same structure
export function SignupForm() {
  // Same hooks as LoginForm
  const { t } = useTranslation()
  const [isLoading, setIsLoading] = useState(false)

  // Same validation pattern
  const handleSubmit = async (data: SignupData) => {
    setIsLoading(true)
    // ...
  }

  return (/* Similar JSX structure */)
}
```

### Example 3: Refactoring (NOT TDD)

**Existing code**:
```typescript
// OLD: Complex, hard to test
function processUser(user: any) {
  if (user && user.email && user.email.includes('@')) {
    return user.email.toLowerCase()
  }
  return null
}
```

**Refactor first, then tests**:
```typescript
// NEW: Simple, testable
function normalizeEmail(email?: string): string | null {
  if (!email || !email.includes('@')) return null
  return email.toLowerCase()
}
```

```typescript
// THEN write tests
describe('normalizeEmail', () => {
  it('returns lowercase email', () => {
    expect(normalizeEmail('TEST@EXAMPLE.COM')).toBe('test@example.com')
  })

  it('returns null for invalid email', () => {
    expect(normalizeEmail('invalid')).toBeNull()
  })
})
```

---

## 📋 Checklist Before Committing

- [ ] **Code is simple** (KISS)
- [ ] **No unnecessary abstraction** (YAGNI)
- [ ] **No duplication** (DRY)
- [ ] **Tests written** (if new code)
- [ ] **Tests pass** (`npm run test`)
- [ ] **No `any` types** (unless necessary)
- [ ] **No `console.log`** (remove debug logs)
- [ ] **ESLint passes** (`npm run lint`)
- [ ] **TypeScript passes** (`npm run type-check`)
- [ ] **i18n keys used** (no hardcoded strings)
- [ ] **Follows existing patterns** (checked similar code)

---

## 🚨 Common Mistakes

### ❌ Over-engineering
```typescript
// BAD: Generic factory for one use case
class DataFetcherFactory<T> {
  constructor(private baseUrl: string) {}
  create(endpoint: string) {
    return new DataFetcher<T>(this.baseUrl + endpoint)
  }
}

// GOOD: Direct, simple
async function getUsers() {
  return await fetch('/api/users').then(r => r.json())
}
```

### ❌ Premature abstraction
```typescript
// BAD: Extract after 1 use
const useFormState = <T>() => { /* complex generic hook */ }

// GOOD: Wait for 3rd use, then extract
const [name, setName] = useState('')
const [email, setEmail] = useState('')
// ... if we do this 3 times, THEN create useFormState
```

### ❌ Testing implementation
```typescript
// BAD: Testing internal state
it('sets isLoading to true', () => {
  const { result } = renderHook(() => useAuth())
  act(() => result.current.login())
  expect(result.current.isLoading).toBe(true)
})

// GOOD: Testing user behavior
it('shows loading spinner while logging in', async () => {
  render(<LoginForm />)
  await userEvent.click(screen.getByRole('button', { name: /log in/i }))
  expect(screen.getByRole('status')).toBeInTheDocument()
})
```

### ❌ Nested test describes
```typescript
// BAD
describe('Component', () => {
  describe('when prop X is true', () => {
    describe('and prop Y is false', () => {
      it('does Z', () => {})
    })
  })
})

// GOOD
describe('Component', () => {
  it('does Z when X is true and Y is false', () => {})
})
```

---

## 💡 Summary

**Remember**:
- **Simple > Clever**
- **Build what's needed NOW**
- **Tests FIRST** (if new code)
- **One describe, multiple it**
- **Reuse existing patterns**
- **Keep tasks SHORT**
- **Think: every line costs money**

**Goal**: Ship working code fast, with confidence, minimal complexity.
