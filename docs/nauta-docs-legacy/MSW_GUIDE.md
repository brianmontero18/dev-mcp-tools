# MSW (Mock Service Worker) Guide

Use MSW to mock API endpoints that don't exist yet during development.

---

## When to Create Mocks

**Create MSW mock when**:
- ✅ Backend endpoint doesn't exist yet
- ✅ Want to develop frontend independently
- ✅ Need predictable test data
- ✅ API is unreliable or slow in development

**Do NOT create mock when**:
- ❌ Real API endpoint exists and is stable
- ❌ Integration testing against real API
- ❌ Endpoint is already mocked

---

## File Structure

```
src/mocks/
├── handlers/
│   ├── auth.ts          # Auth endpoints
│   ├── users.ts         # User endpoints
│   ├── posts.ts         # Post endpoints
│   └── index.ts         # Export all handlers
├── factories/
│   ├── user.ts          # User data factory
│   ├── auth.ts          # Auth data factory
│   └── post.ts          # Post data factory
└── browser.ts           # MSW setup
```

---

## Creating a Handler

### Step 1: Create Handler File

**Location**: `src/mocks/handlers/[feature].ts`

**Example** (`src/mocks/handlers/auth.ts`):

```typescript
import { http, HttpResponse } from 'msw'
import { userFactory } from '../factories/user'

export const authHandlers = [
  // POST /api/auth/login
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json()

    // Simulate validation
    if (body.email === 'invalid@example.com') {
      return HttpResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    // Simulate slow network (optional)
    // await delay(1000)

    // Return mock user
    return HttpResponse.json({
      user: userFactory(),
      token: 'mock-jwt-token-' + Date.now()
    })
  }),

  // POST /api/auth/logout
  http.post('/api/auth/logout', () => {
    return HttpResponse.json({ success: true })
  }),

  // GET /api/auth/me
  http.get('/api/auth/me', ({ cookies }) => {
    const token = cookies.auth_token

    if (!token) {
      return HttpResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    return HttpResponse.json({
      user: userFactory()
    })
  }),
]
```

---

### Step 2: Create Factory

**Location**: `src/mocks/factories/[entity].ts`

**Example** (`src/mocks/factories/user.ts`):

```typescript
import { faker } from '@faker-js/faker'

export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  role: 'user' | 'admin'
  createdAt: string
}

export const userFactory = (overrides?: Partial<User>): User => ({
  id: faker.string.uuid(),
  email: faker.internet.email(),
  name: faker.person.fullName(),
  avatar: faker.image.avatar(),
  role: 'user',
  createdAt: faker.date.past().toISOString(),
  ...overrides,
})

// Variant: Admin user
export const adminUserFactory = (overrides?: Partial<User>): User =>
  userFactory({ role: 'admin', ...overrides })

// Variant: Specific user
export const specificUserFactory = (): User =>
  userFactory({
    id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
  })
```

---

### Step 3: Register Handler

**Location**: `src/mocks/handlers/index.ts`

```typescript
import { authHandlers } from './auth'
import { userHandlers } from './users'
import { postHandlers } from './posts'

export const handlers = [
  ...authHandlers,
  ...userHandlers,
  ...postHandlers,
]
```

---

## Response Patterns

### Success Response
```typescript
http.get('/api/users/:id', ({ params }) => {
  return HttpResponse.json({
    user: userFactory({ id: params.id as string })
  })
})
```

### Error Response
```typescript
http.post('/api/users', async ({ request }) => {
  const body = await request.json()

  // Validation error
  if (!body.email) {
    return HttpResponse.json(
      { error: 'Email is required', field: 'email' },
      { status: 400 }
    )
  }

  // Conflict error
  if (body.email === 'existing@example.com') {
    return HttpResponse.json(
      { error: 'User already exists' },
      { status: 409 }
    )
  }

  return HttpResponse.json({
    user: userFactory(body)
  }, { status: 201 })
})
```

### Delayed Response (simulate loading)
```typescript
import { delay } from 'msw'

http.get('/api/users', async () => {
  await delay(1500) // 1.5 second delay
  return HttpResponse.json({
    users: Array.from({ length: 10 }, () => userFactory())
  })
})
```

### Paginated Response
```typescript
http.get('/api/users', ({ request }) => {
  const url = new URL(request.url)
  const page = parseInt(url.searchParams.get('page') || '1')
  const limit = parseInt(url.searchParams.get('limit') || '10')

  const users = Array.from({ length: limit }, () => userFactory())

  return HttpResponse.json({
    users,
    pagination: {
      page,
      limit,
      total: 100,
      totalPages: 10,
    }
  })
})
```

### Network Error (simulate failure)
```typescript
http.get('/api/users', () => {
  return HttpResponse.error()
})
```

---

## Advanced Patterns

### Stateful Mocks (in-memory database)
```typescript
// src/mocks/db.ts
let users: User[] = [
  userFactory({ id: '1', email: 'user1@example.com' }),
  userFactory({ id: '2', email: 'user2@example.com' }),
]

export const db = {
  users: {
    getAll: () => users,
    getById: (id: string) => users.find(u => u.id === id),
    create: (user: User) => {
      users.push(user)
      return user
    },
    delete: (id: string) => {
      users = users.filter(u => u.id !== id)
    },
  }
}

// src/mocks/handlers/users.ts
import { db } from '../db'

http.get('/api/users', () => {
  return HttpResponse.json({ users: db.users.getAll() })
})

http.post('/api/users', async ({ request }) => {
  const body = await request.json()
  const newUser = userFactory(body)
  db.users.create(newUser)
  return HttpResponse.json({ user: newUser }, { status: 201 })
})
```

### Conditional Responses
```typescript
http.get('/api/users/:id', ({ params, cookies }) => {
  const userId = params.id as string
  const isAdmin = cookies.role === 'admin'

  if (!isAdmin && userId !== cookies.currentUserId) {
    return HttpResponse.json(
      { error: 'Forbidden' },
      { status: 403 }
    )
  }

  return HttpResponse.json({
    user: userFactory({ id: userId })
  })
})
```

---

## Testing with MSW

MSW mocks are automatically active in tests (configured in `vitest.setup.ts`).

### Basic Test
```typescript
import { render, screen, userEvent } from '@testing-library/react'
import { LoginForm } from './LoginForm'

test('login form submits correctly', async () => {
  render(<LoginForm />)

  // This will use the mock POST /api/auth/login handler
  await userEvent.type(
    screen.getByLabelText(/email/i),
    'test@example.com'
  )
  await userEvent.type(
    screen.getByLabelText(/password/i),
    'password123'
  )
  await userEvent.click(screen.getByRole('button', { name: /login/i }))

  expect(await screen.findByText(/welcome/i)).toBeInTheDocument()
})
```

### Override Handler in Test
```typescript
import { server } from 'src/mocks/server'
import { http, HttpResponse } from 'msw'

test('shows error on login failure', async () => {
  // Override handler for this test only
  server.use(
    http.post('/api/auth/login', () => {
      return HttpResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    })
  )

  render(<LoginForm />)

  await userEvent.type(screen.getByLabelText(/email/i), 'wrong@example.com')
  await userEvent.type(screen.getByLabelText(/password/i), 'wrong')
  await userEvent.click(screen.getByRole('button', { name: /login/i }))

  expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument()
})
```

---

## Tips & Best Practices

### ✅ DO
- ✅ Use factories for consistent, realistic data
- ✅ Simulate realistic delays with `delay()`
- ✅ Test error states (400, 401, 404, 500)
- ✅ Use faker for realistic data (names, emails, dates)
- ✅ Keep mocks simple (don't duplicate complex API logic)
- ✅ Test both success and failure cases
- ✅ Use descriptive factory names (`adminUserFactory`, `publishedPostFactory`)

### ❌ DON'T
- ❌ Don't hardcode data (use factories)
- ❌ Don't duplicate real API business logic
- ❌ Don't forget to test error states
- ❌ Don't make mocks too realistic (keep them simple)
- ❌ Don't rely on mocks for integration tests (use real API)

---

## Common Scenarios

### File Upload
```typescript
http.post('/api/upload', async ({ request }) => {
  const formData = await request.formData()
  const file = formData.get('file')

  if (!file) {
    return HttpResponse.json(
      { error: 'File is required' },
      { status: 400 }
    )
  }

  return HttpResponse.json({
    url: `https://cdn.example.com/${faker.string.uuid()}.jpg`,
    size: 1024 * 500, // 500 KB
  })
})
```

### Search/Filter
```typescript
http.get('/api/users/search', ({ request }) => {
  const url = new URL(request.url)
  const query = url.searchParams.get('q') || ''

  const allUsers = Array.from({ length: 50 }, () => userFactory())
  const filtered = allUsers.filter(u =>
    u.name.toLowerCase().includes(query.toLowerCase()) ||
    u.email.toLowerCase().includes(query.toLowerCase())
  )

  return HttpResponse.json({ users: filtered })
})
```

### WebSocket (not supported by MSW)
For WebSocket mocking, use a different library like `mock-socket`.

---

## Debugging

### Log requests
```typescript
http.get('/api/users', ({ request }) => {
  console.log('[MSW] GET /api/users', request.url)
  return HttpResponse.json({ users: [] })
})
```

### Check if MSW is active
```typescript
// In browser console
console.log('MSW active:', window.msw !== undefined)
```

---

## Resources

- [MSW Documentation](https://mswjs.io/docs/)
- [Faker.js Documentation](https://fakerjs.dev/)
- Project examples: `src/mocks/handlers/`
