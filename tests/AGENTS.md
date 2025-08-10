# AGENTS.md - Testing Documentation

## Testing Overview

This directory contains all test files for the AdonisJS application. The testing strategy emphasizes comprehensive coverage, especially for business logic actions, with a focus on functional testing over unit testing.

## Testing Framework

### Japa Testing Framework

The application uses [Japa](https://japa.dev/) as the primary testing framework, which provides:

- **Modern Testing Experience**: Built for Node.js with TypeScript support
- **Flexible Test Organization**: Suite-based test organization
- **Rich Assertion Library**: Comprehensive assertion methods
- **AdonisJS Integration**: Seamless integration with AdonisJS features

### Configuration

#### Test Bootstrap (`tests/bootstrap.ts`)
```typescript
import { assert } from '@japa/assert'
import app from '@adonisjs/core/services/app'
import type { Config } from '@japa/runner/types'
import { pluginAdonisJS } from '@japa/plugin-adonisjs'
import testUtils from '@adonisjs/core/services/test_utils'

export const plugins: Config['plugins'] = [assert(), pluginAdonisJS(app)]

export const runnerHooks: Required<Pick<Config, 'setup' | 'teardown'>> = {
  setup: [() => testUtils.db().truncate()],
  teardown: [],
}

export const configureSuite: Config['configureSuite'] = (suite) => {
  if (['browser', 'functional', 'e2e'].includes(suite.name)) {
    return suite.setup(() => testUtils.httpServer().start())
  }
}
```

#### Test Suites Configuration (`adonisrc.ts`)
```typescript
tests: {
  suites: [
    {
      files: ['tests/unit/**/*.spec(.ts|.js)'],
      name: 'unit',
      timeout: 2000,
    },
    {
      files: ['tests/functional/**/*.spec(.ts|.js)'],
      name: 'functional',
      timeout: 30000,
    },
  ],
  forceExit: false,
}
```

## Test Types and Organization

### Test Suite Types

#### 1. Unit Tests (`tests/unit/`)
- **Purpose**: Test individual functions or classes in isolation
- **Timeout**: 2 seconds (fast execution)
- **When to Use**: Pure functions, utility classes, simple model methods
- **Database**: Not typically required

#### 2. Functional Tests (`tests/functional/`)
- **Purpose**: Test complete workflows including database interactions
- **Timeout**: 30 seconds (allows for database operations)
- **When to Use**: Actions, HTTP endpoints, complex business logic
- **Database**: Full database access with proper cleanup

### Directory Structure

```
tests/
├── AGENTS.md                                    # This documentation
├── bootstrap.ts                                 # Test framework configuration
├── unit/                                        # Unit tests (isolated testing)
│   ├── utils/
│   │   ├── format_helper.spec.ts
│   │   └── validation_utils.spec.ts
│   └── models/
│       └── user_model.spec.ts
├── functional/                                  # Functional tests (integration)
│   ├── actions/                                # Action tests (MANDATORY)
│   │   ├── auth/
│   │   │   ├── register_user_action.spec.ts
│   │   │   ├── login_user_action.spec.ts
│   │   │   └── reset_password_action.spec.ts
│   │   ├── orders/
│   │   │   ├── create_order_action.spec.ts
│   │   │   └── process_payment_action.spec.ts
│   │   └── notifications/
│   │       └── send_email_action.spec.ts
│   ├── controllers/                            # HTTP endpoint tests
│   │   ├── auth_controller.spec.ts
│   │   ├── users_controller.spec.ts
│   │   └── orders_controller.spec.ts
│   ├── middleware/                             # Middleware tests
│   │   ├── auth_middleware.spec.ts
│   │   └── cors_middleware.spec.ts
│   └── models/                                 # Model relationship tests
│       ├── user_relationships.spec.ts
│       └── order_relationships.spec.ts
└── fixtures/                                   # Test data files
    ├── users.json
    └── orders.json
```

## Mandatory Action Testing

**CRITICAL REQUIREMENT**: Every action in `app/actions/` MUST have comprehensive functional tests.

### Why Actions Must Be Tested

1. **Business Logic**: Actions contain core business logic that must work correctly
2. **Integration Points**: Actions integrate models, services, and external APIs
3. **Error Handling**: Actions handle business rule violations and edge cases
4. **Data Integrity**: Actions ensure data consistency across operations

### What NOT to Test in Actions

**IMPORTANT**: Focus on testing business logic, not framework features. Avoid testing:

1. **ORM Features**:
   - Auto-generated timestamps (`createdAt`, `updatedAt`)
   - Auto-incrementing IDs
   - Property existence on models
   - Database field types

2. **Framework Features**:
   - Validation rules (test at controller level)
   - Serialization behavior
   - TypeScript type checking
   - Hash algorithms (trust the framework)

3. **Implementation Details**:
   - Specific error message text
   - Password hash lengths or formats
   - Internal method calls
   - Database query specifics

4. **External Dependencies**:
   - Database constraint enforcement (trust the database)
   - Third-party service implementations
   - Network timeouts or retries

### Action Test Structure

```typescript
import { test } from '@japa/runner'
import User from '#models/user'
import { UserFactory } from '#database/factories/user'
import RegisterUserAction from '#actions/auth/register_user_action'

test.group('RegisterUserAction', () => {
  // No setup needed - database is automatically reset after each test cycle
  // and factories handle test data creation
  
  test('creates user with hashed password and saves to database', async ({ assert }) => {
    const action = new RegisterUserAction()
    
    const user = await action.handle({
      email: 'test@example.com',
      password: 'password123'
    })
    
    // Test business logic: user creation
    assert.exists(user.id)
    assert.equal(user.email, 'test@example.com')
    
    // Test business logic: password hashing
    assert.notEqual(user.password, 'password123')
    
    // Test integration: database persistence
    const savedUser = await User.find(user.id)
    assert.isNotNull(savedUser)
  })

  test('prevents duplicate email registration', async ({ assert }) => {
    await UserFactory.merge({ email: 'existing@example.com' }).create()
    
    const action = new RegisterUserAction()
    
    // Test business rule: unique email constraint
    await assert.rejects(
      () => action.handle({
        email: 'existing@example.com',
        password: 'password123'
      })
    )
  })
})
```

### Action Testing Requirements

1. **All Execution Paths**: Test success, failure, and edge cases
2. **Database Integration**: Use real database with transaction isolation
3. **Error Handling**: Verify proper exception throwing
4. **Side Effects**: Test all database changes and external service calls
5. **Business Rules**: Validate all business logic constraints

## Database Testing Strategies

### Database Reset vs Transaction Isolation

**Default Approach**: Use the built-in database reset mechanism for most tests:

```typescript
test.group('MyTests', () => {
  // No setup needed - database is automatically truncated after each test cycle
  // This is configured in tests/bootstrap.ts
  
  test('my test', async ({ assert }) => {
    const user = await UserFactory.create()
    // Test logic here
  })
})
```

**When to Use Transaction Isolation**: Only use transactions when you need fine-grained control:

```typescript
test.group('ComplexTransactionTests', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })
  
  test('complex multi-step operation', async ({ assert }) => {
    // Test that requires transaction rollback for cleanup
  })
})
```

**Key Rule**: Don't use transactions unless you have a specific need - the framework handles database cleanup automatically.

### Factory Usage

Use model factories for consistent test data:

```typescript
import { UserFactory } from '#database/factories/user'

// Create test user
const user = await UserFactory.create()

// Create with specific attributes
const admin = await UserFactory.merge({ role: 'admin' }).create()

// Create multiple records
const users = await UserFactory.createMany(5)

// Create with relationships
const userWithPosts = await UserFactory
  .with('posts', 3)
  .create()
```

### Database State Verification

Always verify database changes in functional tests:

```typescript
test('creates user in database', async ({ assert }) => {
  const action = new RegisterUserAction()
  
  const user = await action.handle({
    email: 'test@example.com',
    password: 'password123'
  })
  
  // Verify in database
  const dbUser = await User.find(user.id)
  assert.isNotNull(dbUser)
  assert.equal(dbUser.email, 'test@example.com')
  
  // Verify count
  const userCount = await User.query().count('* as total')
  assert.equal(userCount[0].total, 1)
})
```

## HTTP Controller Testing

### Testing HTTP Endpoints

```typescript
import { test } from '@japa/runner'
import { UserFactory } from '#database/factories/user'

test.group('AuthController', (group) => {
  group.each.setup(async () => {
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('POST /register creates new user', async ({ client, assert }) => {
    const response = await client
      .post('/register')
      .json({
        email: 'test@example.com',
        password: 'password123'
      })
      .expectStatus(302) // Redirect after success

    // Verify user was created
    const user = await User.findBy('email', 'test@example.com')
    assert.isNotNull(user)
  })

  test('POST /register with invalid data returns errors', async ({ client }) => {
    const response = await client
      .post('/register')
      .json({
        email: 'invalid-email',
        password: '123' // Too short
      })
      .expectStatus(422)

    response.assertBodyContains({
      errors: {
        email: ['The email field must be a valid email address'],
        password: ['The password field must be at least 8 characters']
      }
    })
  })

  test('POST /login authenticates user', async ({ client, assert }) => {
    // Create test user
    const user = await UserFactory.merge({
      email: 'test@example.com',
      password: 'password123'
    }).create()

    const response = await client
      .post('/login')
      .json({
        email: 'test@example.com',
        password: 'password123'
      })
      .expectStatus(302)

    // Verify authentication cookie is set
    assert.exists(response.cookies().find(cookie => cookie.name === 'session'))
  })
})
```

### Testing Authentication

```typescript
test.group('Protected Routes', (group) => {
  group.each.setup(async () => {
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('requires authentication', async ({ client }) => {
    await client
      .get('/dashboard')
      .expectStatus(302)
      .expectRedirectsTo('/login')
  })

  test('allows access when authenticated', async ({ client }) => {
    const user = await UserFactory.create()

    await client
      .get('/dashboard')
      .loginAs(user)
      .expectStatus(200)
  })
})
```

## Error Testing Patterns

### Testing Exception Throwing

```typescript
test('throws specific exception', async ({ assert }) => {
  const action = new ProcessPaymentAction()
  
  // Test insufficient funds
  await assert.rejects(
    () => action.handle({
      amount: 1000,
      userId: user.id
    }),
    InsufficientFundsException
  )
})

test('throws with correct message', async ({ assert }) => {
  try {
    await action.handle(invalidData)
    assert.fail('Should have thrown exception')
  } catch (error) {
    assert.instanceOf(error, ValidationException)
    assert.equal(error.message, 'Invalid email format')
  }
})
```

### Testing Error Recovery

```typescript
test('handles external service failure gracefully', async ({ assert }) => {
  // Mock external service to fail
  const mockEmailService = {
    send: () => {
      throw new Error('Service unavailable')
    }
  }

  const action = new SendWelcomeEmailAction()
  action.emailService = mockEmailService

  // Should not throw, but handle gracefully
  const result = await action.handle({ userId: user.id })
  
  assert.isTrue(result.attempted)
  assert.isFalse(result.successful)
})
```

## Testing Best Practices

### 1. Test Organization

```typescript
test.group('FeatureName', (group) => {
  // Group setup - runs once per group
  group.setup(async () => {
    // Setup that applies to all tests in group
  })

  // Individual test setup - runs before each test
  group.each.setup(async () => {
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('specific behavior', async ({ assert }) => {
    // Test implementation
  })
})
```

### 2. Meaningful Test Names

```typescript
// Good: Descriptive and specific
test('creates user with hashed password and sends welcome email')
test('throws InsufficientFundsException when balance is too low')
test('redirects to dashboard after successful login')

// Avoid: Vague or implementation-focused
test('test user creation')
test('password hashing works')
test('login function')
```

### 3. Arrange, Act, Assert Pattern

```typescript
test('processes order successfully', async ({ assert }) => {
  // Arrange: Set up test data
  const user = await UserFactory.create()
  const product = await ProductFactory.create()
  const order = await OrderFactory.merge({
    userId: user.id,
    items: [{ productId: product.id, quantity: 2 }]
  }).create()

  // Act: Execute the action
  const result = await processOrderAction.handle({
    orderId: order.id
  })

  // Assert: Verify the results
  assert.equal(result.status, 'processed')
  assert.exists(result.payment)
  
  // Verify database state
  await order.refresh()
  assert.equal(order.status, 'processed')
})
```

### 4. Database-Agnostic Testing

```typescript
// Good: Works with any database
test('throws error for duplicate email', async ({ assert }) => {
  await UserFactory.merge({ email: 'test@example.com' }).create()
  
  await assert.rejects(
    () => registerUserAction.handle({
      email: 'test@example.com',
      password: 'password'
    })
  )
})

// Avoid: Database-specific error messages
test('throws UNIQUE constraint error', async ({ assert }) => {
  // Don't test specific database error messages
  await assert.rejects(
    () => action.handle(data),
    'SQLITE_CONSTRAINT: UNIQUE constraint failed'
  )
})
```

### 5. Test Data Management

```typescript
// Good: Use factories for consistent data
const user = await UserFactory.merge({
  email: 'specific@example.com'
}).create()

// Good: Use meaningful test data
const longEmail = 'a'.repeat(100) + '@example.com'

// Avoid: Hardcoded realistic data that might conflict
const user = await User.create({
  email: 'john.doe@gmail.com', // Might conflict in parallel tests
  password: 'password123'
})
```

## Performance Testing

### Testing Response Times

```typescript
test('processes large batch efficiently', async ({ assert }) => {
  const users = await UserFactory.createMany(1000)
  
  const startTime = Date.now()
  await bulkProcessUsersAction.handle({
    userIds: users.map(u => u.id),
    operation: 'activate'
  })
  const duration = Date.now() - startTime
  
  assert.isBelow(duration, 5000) // Should complete within 5 seconds
})
```

### Memory Usage Testing

```typescript
test('handles large datasets without memory leaks', async ({ assert }) => {
  const initialMemory = process.memoryUsage().heapUsed
  
  // Process large dataset
  await processLargeDatasetAction.handle({
    batchSize: 10000
  })
  
  // Force garbage collection
  if (global.gc) {
    global.gc()
  }
  
  const finalMemory = process.memoryUsage().heapUsed
  const memoryGrowth = finalMemory - initialMemory
  
  // Memory growth should be reasonable
  assert.isBelow(memoryGrowth, 50 * 1024 * 1024) // Less than 50MB
})
```

## Mocking and Stubbing

### External Service Mocking

```typescript
test('handles email service failure', async ({ assert }) => {
  // Mock the email service
  const mockEmailService = {
    send: sinon.stub().rejects(new Error('Service unavailable'))
  }
  
  const action = new SendNotificationAction()
  action.emailService = mockEmailService
  
  // Should handle failure gracefully
  const result = await action.handle({ userId: user.id })
  
  assert.isFalse(result.emailSent)
  assert.isTrue(result.fallbackUsed)
})
```

### Dependency Injection for Testing

```typescript
export default class ProcessPaymentAction {
  constructor(
    private paymentGateway: PaymentGatewayInterface = new StripeGateway()
  ) {}

  async handle(payload: PaymentPayload) {
    return await this.paymentGateway.process(payload)
  }
}

// In tests
test('handles payment gateway failure', async ({ assert }) => {
  const mockGateway = {
    process: () => {
      throw new PaymentFailedException('Card declined')
    }
  }
  
  const action = new ProcessPaymentAction(mockGateway)
  
  await assert.rejects(
    () => action.handle(paymentData),
    PaymentFailedException
  )
})
```

## Running Tests

### Command Line Usage

```bash
# Run all tests
yarn test

# Run specific test file
yarn test --files="tests/functional/actions/auth/register_user_action.spec.ts"

# Run tests with pattern matching
yarn test --grep="should create user"

# Run tests in watch mode
yarn test --watch

# Run only functional tests
yarn test --suites="functional"

# Run only unit tests
yarn test --suites="unit"

# Run tests with specific timeout
yarn test --timeout=60000
```

### Debugging Tests

```typescript
// Add debugging output
test('debug failing test', async ({ assert }) => {
  console.log('Test data:', testData)
  
  const result = await action.handle(testData)
  console.log('Action result:', result)
  
  assert.exists(result)
})

// Use browser debugging (in VS Code)
// Set breakpoints and run with debugger
```

### Environment Configuration

```typescript
// tests/.env
NODE_ENV=test
DB_DATABASE=test_database
DB_USERNAME=test_user
DB_PASSWORD=test_password

# Use in-memory database for speed
DB_CONNECTION=sqlite
DB_DATABASE=:memory:
```

## Continuous Integration

### GitHub Actions Example

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:13
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'yarn'
          
      - name: Install dependencies
        run: yarn install --frozen-lockfile
        
      - name: Run migrations
        run: node ace migration:run
        env:
          DB_CONNECTION: pg
          DB_HOST: localhost
          DB_PORT: 5432
          DB_USERNAME: postgres
          DB_PASSWORD: postgres
          DB_DATABASE: test_db
          
      - name: Run tests
        run: yarn test
```

## Testing Anti-Patterns to Avoid

### 1. Over-Testing Framework Features

```typescript
// ❌ Bad: Testing ORM timestamps
test('sets createdAt timestamp', async ({ assert }) => {
  const user = await registerUserAction.handle(userData)
  assert.exists(user.createdAt)
  assert.instanceOf(user.createdAt, DateTime)
})

// ✅ Good: Focus on business logic only
test('creates user with hashed password', async ({ assert }) => {
  const user = await registerUserAction.handle(userData)
  assert.notEqual(user.password, userData.password)
})
```

### 2. Redundant Test Cases

```typescript
// ❌ Bad: Multiple tests for the same functionality
test('creates user', async ({ assert }) => {
  const user = await action.handle(userData)
  assert.exists(user.id)
})

test('saves user to database', async ({ assert }) => {
  const user = await action.handle(userData)
  const saved = await User.find(user.id)
  assert.exists(saved)
})

test('returns user object', async ({ assert }) => {
  const user = await action.handle(userData)
  assert.exists(user)
})

// ✅ Good: Single consolidated test
test('creates and saves user with hashed password', async ({ assert }) => {
  const user = await action.handle(userData)
  
  assert.exists(user.id)
  assert.notEqual(user.password, userData.password)
  
  const saved = await User.find(user.id)
  assert.isNotNull(saved)
})
```

### 3. Property Existence Testing

```typescript
// ❌ Bad: Testing property existence and types
test('user has correct properties', async ({ assert }) => {
  const user = await action.handle(userData)
  
  assert.exists(user.id)
  assert.exists(user.email)
  assert.exists(user.password)
  assert.isNumber(user.id)
  assert.isString(user.email)
  assert.isUndefined(user.fullName)
})

// ✅ Good: Test business behavior
test('creates user with provided email', async ({ assert }) => {
  const user = await action.handle({
    email: 'test@example.com',
    password: 'password123'
  })
  
  assert.equal(user.email, 'test@example.com')
})
```

### 4. Testing Validation at Wrong Level

```typescript
// ❌ Bad: Testing validation in action tests
test('rejects empty email', async ({ assert }) => {
  await assert.rejects(() => action.handle({
    email: '',
    password: 'password123'
  }))
})

test('rejects invalid email format', async ({ assert }) => {
  await assert.rejects(() => action.handle({
    email: 'invalid-email',
    password: 'password123'
  }))
})

// ✅ Good: Test validation in controller tests
test('POST /register validates email format', async ({ client }) => {
  const response = await client
    .post('/register')
    .json({
      email: 'invalid-email',
      password: 'password123'
    })
    .expectStatus(422)
})
```

## Common Testing Pitfalls

### 1. Testing Implementation Details

```typescript
// Avoid: Testing internal implementation
test('calls specific method', async () => {
  const spy = sinon.spy(service, 'internalMethod')
  await action.handle(data)
  assert.isTrue(spy.called)
})

// Good: Testing behavior and outcomes
test('creates user and sends notification', async ({ assert }) => {
  const result = await action.handle(data)
  
  assert.exists(result.user)
  assert.isTrue(result.notificationSent)
})
```

### 2. Flaky Tests

```typescript
// Avoid: Time-dependent tests
test('processes within time limit', async ({ assert }) => {
  const start = Date.now()
  await action.handle(data)
  const duration = Date.now() - start
  
  assert.isBelow(duration, 1000) // Flaky due to system load
})

// Good: Deterministic tests
test('processes successfully', async ({ assert }) => {
  const result = await action.handle(data)
  assert.equal(result.status, 'completed')
})
```

### 3. Test Dependencies

```typescript
// Avoid: Tests depending on each other
test('creates user', async () => {
  // Creates user with ID 1
})

test('updates user', async () => {
  // Expects user with ID 1 to exist from previous test
})

// Good: Independent tests
test('updates user', async ({ assert }) => {
  const user = await UserFactory.create()
  const result = await updateUserAction.handle({
    userId: user.id,
    name: 'New Name'
  })
  assert.equal(result.name, 'New Name')
})
```

## Integration with Documentation

This testing documentation works together with other AGENTS.md files:

- **Actions** (`app/actions/AGENTS.md`): Provides action implementation patterns that must be tested
- **Models** (`app/models/AGENTS.md`): Documents model behavior that should be tested
- **Factories** (`database/factories/AGENTS.md`): Explains factory usage for test data
- **Controllers** (`app/controllers/AGENTS.md`): Documents controller patterns for HTTP testing
- **Exceptions** (`app/exceptions/AGENTS.md`): Documents exception handling for error testing

## Test Maintenance

### Keeping Tests Updated

1. **Update tests when code changes**: Always update corresponding tests
2. **Refactor tests**: Keep test code as clean as production code
3. **Review test coverage**: Ensure new features have comprehensive tests
4. **Delete obsolete tests**: Remove tests for deleted functionality

### Test Code Quality

```typescript
// Good: Clear, maintainable test
test('registers user with valid email and password', async ({ assert }) => {
  const userData = {
    email: 'user@example.com',
    password: 'securePassword123'
  }
  
  const user = await registerUserAction.handle(userData)
  
  assert.exists(user.id)
  assert.equal(user.email, userData.email)
  assert.notEqual(user.password, userData.password) // Should be hashed
})

// Avoid: Unclear, hard to maintain
test('registration', async ({ assert }) => {
  const u = await rua.handle({e: 'a@b.c', p: '123'})
  assert.exists(u)
})
```

## Summary

Testing is a critical part of the development workflow in this AdonisJS application. Key requirements:

### Do Test
1. **All actions MUST be tested** with comprehensive functional tests
2. **Business logic and workflows** that actions are responsible for
3. **Integration between actions and database/services**
4. **Error handling for business rule violations**
5. **Real scenarios** that users will encounter

### Don't Test
1. **Framework features** like ORM timestamps, auto-incrementing IDs
2. **Property existence or types** (TypeScript handles this)
3. **Validation rules** in action tests (test at controller level)
4. **Implementation details** like specific error messages or hash formats
5. **Multiple redundant tests** for the same functionality

### Best Practices
1. **Use database transactions** for proper test isolation
2. **Write focused, consolidated tests** that cover business behavior
3. **Test behavior, not implementation details**
4. **Keep tests maintainable** with clear, descriptive names
5. **Follow the established patterns** for consistency across the codebase

For specific implementation patterns, refer to the relevant AGENTS.md files in each domain directory.