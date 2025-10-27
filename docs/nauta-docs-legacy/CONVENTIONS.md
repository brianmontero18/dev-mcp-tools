# Nauta Naming Conventions

These conventions are enforced by Aurea MCP tools and ESLint.

---

## File Naming

### Components
- **Format**: PascalCase
- **Example**: `UserProfile.tsx`, `LoginButton.tsx`, `Avatar.tsx`

### Hooks
- **Format**: camelCase with `use` prefix
- **Example**: `useUserData.ts`, `useAuth.ts`, `useDebounce.ts`

### Utils
- **Format**: camelCase
- **Example**: `formatDate.ts`, `validateEmail.ts`, `capitalize.ts`

### Test Files
- **Format**: Same as source + `.test.tsx`
- **Example**:
  - `UserProfile.test.tsx`
  - `formatDate.test.ts`
  - `useAuth.test.ts`

---

## Folder Structure

### Feature Modules
```
src/features/[feature]/
├── components/       # Feature-specific components
├── hooks/           # Feature-specific hooks
├── utils/           # Feature-specific utils
└── index.ts         # Public API (exports)
```

**Import rule**:
- ✅ Use absolute imports: `import { X } from 'src/features/auth'`
- ❌ No relative imports outside feature folder (enforced by ESLint)

**Example**:
```typescript
// ✅ GOOD
import { useAuth } from 'src/features/auth'

// ❌ BAD (if outside auth folder)
import { useAuth } from '../../features/auth'
```

### Shared Code
```
src/
├── components/      # Shared UI components (Button, Card, etc.)
├── hooks/          # Shared hooks (useMediaQuery, useLocalStorage)
└── utils/          # Shared utilities (formatDate, api client)
```

---

## Commits (enforced by Aurea MCP)

### Format
```
type(scope): message [NT-XXXX]
```

### Types
- `feat` - New feature
- `fix` - Bug fix
- `chore` - Maintenance (deps, config)
- `refactor` - Code refactoring (no behavior change)
- `test` - Adding/updating tests
- `docs` - Documentation changes

### Examples
```bash
feat(auth): add login form [NT-1234]
fix(users): handle null email [NT-5678]
chore(deps): update react-query [NT-9012]
refactor(auth): split LoginForm component [NT-3456]
test(utils): add tests for validateEmail [NT-7890]
```

### Rules (enforced by aurea.git.commit)
- ✅ **English only** (ASCII characters)
- ✅ **Imperative mood** ("add" not "added", "fix" not "fixed")
- ✅ **Lowercase message** (except proper nouns)
- ✅ **Include ticket reference** [NT-XXXX]
- ❌ **No AI tool mentions** (Claude, ChatGPT, etc.)

---

## Branching (enforced by Aurea MCP)

### Format
```
type/NT-XXXX-short-title
```

### Types
- `feature/` - New features
- `hotfix/` - Critical production fixes

### Examples
```bash
feature/NT-1234-login-form
feature/NT-5678-user-profile
hotfix/NT-9012-null-check
hotfix/NT-3456-api-timeout
```

### Rules (enforced by aurea.git.create_branch)
- ✅ **Ticket prefix**: Must be NT-
- ✅ **Kebab-case title**: lowercase-with-dashes
- ✅ **Max 4 words** in title
- ✅ **Duplicate detection**: Warns if branch for same ticket exists

---

## Component Naming Patterns

### UI Components
```
Button.tsx       // Generic button
LoginButton.tsx  // Specific variant
IconButton.tsx   // Icon variant
```

### Containers
```
UserProfileContainer.tsx  // Container component
LoginFormContainer.tsx    // Form container
```

### Pages (Next.js App Router)
```
app/
├── login/
│   └── page.tsx         // Login page
├── users/
│   └── [id]/
│       └── page.tsx     // User detail page
```

---

## Hook Naming Patterns

### Data Hooks
```
useUserData.ts      // Fetch user data
useAuthToken.ts     // Get auth token
```

### Behavior Hooks
```
useDebounce.ts      // Debounce value
useMediaQuery.ts    // Media query check
useLocalStorage.ts  // Local storage sync
```

---

## Util Naming Patterns

### Formatters
```
formatDate.ts       // Date formatting
formatCurrency.ts   // Currency formatting
```

### Validators
```
validateEmail.ts    // Email validation
validatePassword.ts // Password validation
```

### Helpers
```
capitalize.ts       // Capitalize string
debounce.ts        // Debounce function
```

---

## i18n Key Naming

### Pattern
```
[namespace].[section].[key]
```

### Examples
```typescript
t('auth.login.emailLabel')        // "Email"
t('auth.login.passwordLabel')     // "Password"
t('users.profile.saveButton')     // "Save Profile"
t('common.errors.networkError')   // "Network Error"
```

### Namespaces
- `auth.*` - Authentication
- `users.*` - User management
- `common.*` - Shared strings
- `errors.*` - Error messages
- `validation.*` - Validation messages

---

## Test Naming

### Test suites
```typescript
describe('LoginForm', () => {
  // Component tests
})

describe('useAuth', () => {
  // Hook tests
})

describe('validateEmail', () => {
  // Util tests
})
```

### Test cases
```typescript
it('renders email input', () => {})
it('shows error for invalid email', () => {})
it('calls onSubmit with form data', () => {})
```

---

## Constants Naming

### Enums/Constants
```typescript
// SCREAMING_SNAKE_CASE
const API_BASE_URL = 'https://api.example.com'
const MAX_RETRIES = 3
const DEFAULT_LOCALE = 'en'
```

### Config objects
```typescript
// camelCase
const apiConfig = { ... }
const authConfig = { ... }
```

---

## CSS/Tailwind Classes

### Component styles
```typescript
// Use descriptive, semantic class names
<div className="user-profile-container">
  <h1 className="profile-title">...</h1>
  <p className="profile-bio">...</p>
</div>
```

### Avoid magic values
```typescript
// ❌ BAD
<div className="p-[13px] bg-[#3B82F6]">

// ✅ GOOD
<div className="p-3 bg-blue-500">
```

---

## Summary

- **Files**: PascalCase (components), camelCase (hooks/utils)
- **Commits**: `type(scope): message [TICKET]` (English, imperative)
- **Branches**: `type/TICKET-kebab-title`
- **Imports**: Absolute paths, no relative outside feature folder
- **Tests**: Same name as source + `.test.tsx`
- **i18n**: `namespace.section.key`

All enforced by Aurea MCP tools and ESLint.
