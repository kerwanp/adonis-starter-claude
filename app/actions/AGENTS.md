# AGENTS.md - Actions Documentation

## Actions Overview

This directory contains all business logic actions for the application. Actions encapsulate complex business operations and are called by controllers to perform specific tasks.

## Action Principles

### Single Responsibility
Each action should have a single, well-defined purpose. An action represents one business operation.

### Naming Convention
- Actions should be named in PascalCase with `Action` suffix
- Use verb-noun format for clarity
- Examples: `RegisterUserAction`, `SendEmailAction`, `ProcessPaymentAction`

## Action Structure

### Basic Structure
```typescript
export default class ExampleAction {
  async handle(payload: PayloadType): Promise<ReturnType> {
    // Business logic here
  }
}
```

### With Dependencies
```typescript
import { inject } from '@adonisjs/core'
import UserRepository from '#repositories/user_repository'
import EmailService from '#services/email_service'

@inject()
export default class RegisterUserAction {
  constructor(
    private userRepository: UserRepository,
    private emailService: EmailService
  ) {}

  async handle(payload: RegisterPayload): Promise<User> {
    // Validate business rules
    await this.validateUniqueEmail(payload.email)
    
    // Execute business logic
    const user = await this.userRepository.create(payload)
    
    // Side effects
    await this.emailService.sendWelcomeEmail(user)
    
    return user
  }

  private async validateUniqueEmail(email: string) {
    const exists = await this.userRepository.findByEmail(email)
    if (exists) {
      throw new BusinessException('Email already registered')
    }
  }
}
```

## Action Patterns

### Input/Output Types
Always define clear input and output types:

```typescript
interface CreateOrderPayload {
  userId: number
  items: OrderItem[]
  shippingAddress: Address
}

interface CreateOrderResult {
  order: Order
  invoice: Invoice
  trackingNumber: string
}

export default class CreateOrderAction {
  async handle(payload: CreateOrderPayload): Promise<CreateOrderResult> {
    // Implementation
  }
}
```

### Error Handling
Actions should throw meaningful business exceptions:

```typescript
export default class ProcessPaymentAction {
  async handle(payload: PaymentPayload): Promise<Payment> {
    if (payload.amount <= 0) {
      throw new InvalidPaymentAmountException()
    }

    if (!await this.hasSufficientFunds(payload)) {
      throw new InsufficientFundsException()
    }

    try {
      return await this.processPayment(payload)
    } catch (error) {
      throw new PaymentProcessingException(error.message)
    }
  }
}
```

### Transactions
Use database transactions for operations that must be atomic:

```typescript
import Database from '@ioc:Adonis/Lucid/Database'

export default class TransferFundsAction {
  async handle(payload: TransferPayload): Promise<Transfer> {
    const trx = await Database.transaction()

    try {
      await this.debitAccount(payload.from, payload.amount, trx)
      await this.creditAccount(payload.to, payload.amount, trx)
      const transfer = await this.createTransferRecord(payload, trx)
      
      await trx.commit()
      return transfer
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }
}
```

### Composing Actions
Actions can call other actions for complex workflows:

```typescript
export default class CompleteOrderAction {
  constructor(
    private processPaymentAction: ProcessPaymentAction,
    private createShipmentAction: CreateShipmentAction,
    private sendNotificationAction: SendNotificationAction
  ) {}

  async handle(payload: CompleteOrderPayload): Promise<OrderCompletion> {
    // Process payment first
    const payment = await this.processPaymentAction.handle({
      orderId: payload.orderId,
      paymentMethod: payload.paymentMethod
    })

    // Create shipment
    const shipment = await this.createShipmentAction.handle({
      orderId: payload.orderId,
      address: payload.shippingAddress
    })

    // Send notifications
    await this.sendNotificationAction.handle({
      type: 'order_completed',
      userId: payload.userId,
      data: { payment, shipment }
    })

    return { payment, shipment }
  }
}
```

## Testing Actions

**IMPORTANT: ALL actions MUST be tested with functional tests, not unit tests.** Actions contain business logic that should be tested against the real database and services to ensure proper integration.

### Mandatory Testing Requirements

1. **Every action must have comprehensive functional tests**
2. **Test all possible execution paths (success and failure scenarios)**
3. **Test with real database transactions**
4. **Test all business rules and validations**
5. **Test error handling and exception throwing**

### Functional Test Structure

```typescript
import { test } from '@japa/runner'
import { UserFactory } from '#database/factories/user_factory'
import RegisterUserAction from '#actions/register_user_action'
import User from '#models/user'

test.group('RegisterUserAction', (group) => {
  group.each.setup(async () => {
    // Use real database with transactions for isolation
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('creates user with valid payload', async ({ assert }) => {
    const action = new RegisterUserAction()

    const payload = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User'
    }

    const user = await action.handle(payload)

    // Assert user was actually created in database
    assert.equal(user.email, payload.email)
    assert.equal(user.name, payload.name)
    assert.exists(user.id)

    // Verify user exists in database
    const dbUser = await User.find(user.id)
    assert.isNotNull(dbUser)
    assert.equal(dbUser.email, payload.email)
  })

  test('throws error for duplicate email', async ({ assert }) => {
    // Create existing user in database
    await UserFactory.merge({ email: 'test@example.com' }).create()

    const action = new RegisterUserAction()
    const payload = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User'
    }

    await assert.rejects(
      () => action.handle(payload),
      'Email already registered'
    )

    // Verify no duplicate user was created
    const users = await User.query().where('email', 'test@example.com')
    assert.lengthOf(users, 1)
  })

  test('sends welcome email after user creation', async ({ assert }) => {
    const action = new RegisterUserAction()
    const payload = {
      email: 'test@example.com',
      password: 'password123', 
      name: 'Test User'
    }

    await action.handle(payload)

    // Verify email was sent (test against real email service or queue)
    const sentEmails = await getSentEmails() // Your email testing helper
    assert.lengthOf(sentEmails, 1)
    assert.equal(sentEmails[0].to, payload.email)
    assert.include(sentEmails[0].subject, 'Welcome')
  })

  test('handles external service failures gracefully', async ({ assert }) => {
    // Temporarily break email service
    await simulateEmailServiceFailure()

    const action = new RegisterUserAction()
    const payload = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User'
    }

    // Should still create user even if email fails
    const user = await action.handle(payload)
    assert.exists(user.id)

    // Verify user was created despite email failure
    const dbUser = await User.find(user.id)
    assert.isNotNull(dbUser)
  })
})
```

### Testing Complex Actions

```typescript
test.group('ProcessOrderAction', (group) => {
  group.each.setup(async () => {
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('processes complete order workflow', async ({ assert }) => {
    // Setup test data with real database records
    const user = await UserFactory.merge({ balance: 1000 }).create()
    const product = await ProductFactory.merge({ 
      price: 100, 
      stock: 50 
    }).create()
    const order = await OrderFactory.merge({
      userId: user.id,
      status: 'pending',
      total: 300
    }).create()

    const action = new ProcessOrderAction()
    const result = await action.handle({
      orderId: order.id,
      paymentMethod: 'balance'
    })

    // Verify all side effects in database
    await user.refresh()
    await product.refresh() 
    await order.refresh()

    assert.equal(user.balance, 700) // Balance deducted
    assert.equal(product.stock, 47) // Stock reduced
    assert.equal(order.status, 'processed') // Status updated
    assert.exists(result.payment)
    assert.exists(result.shipment)
  })

  test('handles insufficient funds', async ({ assert }) => {
    const user = await UserFactory.merge({ balance: 50 }).create()
    const order = await OrderFactory.merge({
      userId: user.id,
      total: 100
    }).create()

    const action = new ProcessOrderAction()

    await assert.rejects(
      () => action.handle({
        orderId: order.id,
        paymentMethod: 'balance'
      }),
      InsufficientFundsException
    )

    // Verify nothing was changed in database
    await user.refresh()
    await order.refresh()
    
    assert.equal(user.balance, 50) // Balance unchanged
    assert.equal(order.status, 'pending') // Status unchanged
  })

  test('handles concurrent order processing', async ({ assert }) => {
    const user = await UserFactory.merge({ balance: 100 }).create()
    const order = await OrderFactory.merge({
      userId: user.id,
      total: 100
    }).create()

    const action1 = new ProcessOrderAction()
    const action2 = new ProcessOrderAction()

    // Process same order concurrently
    const promises = [
      action1.handle({ orderId: order.id, paymentMethod: 'balance' }),
      action2.handle({ orderId: order.id, paymentMethod: 'balance' })
    ]

    // One should succeed, one should fail
    const results = await Promise.allSettled(promises)
    
    const successful = results.filter(r => r.status === 'fulfilled')
    const failed = results.filter(r => r.status === 'rejected')

    assert.lengthOf(successful, 1)
    assert.lengthOf(failed, 1)

    // Verify database consistency
    await user.refresh()
    assert.equal(user.balance, 0) // Only charged once
  })
})
```

### Testing Database Transactions

```typescript
test('rolls back transaction on failure', async ({ assert }) => {
  const user = await UserFactory.create()
  const initialUserCount = await User.query().count('* as total')
  
  // Mock service to fail after database writes
  const mockEmailService = {
    sendWelcomeEmail: () => {
      throw new Error('Email service unavailable')
    }
  }

  const action = new RegisterUserAction()
  action.emailService = mockEmailService // Inject mock

  await assert.rejects(() => action.handle({
    email: 'test@example.com',
    password: 'password123',
    name: 'Test User'
  }))

  // Verify database was rolled back
  const finalUserCount = await User.query().count('* as total')
  assert.equal(finalUserCount[0].total, initialUserCount[0].total)
})
```

### Testing Action Composition

```typescript
test('action calls other actions correctly', async ({ assert }) => {
  const user = await UserFactory.create()
  
  const completeOrderAction = new CompleteOrderAction()
  const result = await completeOrderAction.handle({
    orderId: order.id,
    userId: user.id,
    paymentMethod: 'credit_card',
    shippingAddress: addressData
  })

  // Verify all sub-actions executed
  assert.exists(result.payment)
  assert.exists(result.shipment)
  assert.exists(result.notification)

  // Verify database changes from all actions
  const payments = await Payment.query().where('order_id', order.id)
  const shipments = await Shipment.query().where('order_id', order.id)
  const notifications = await Notification.query().where('user_id', user.id)

  assert.lengthOf(payments, 1)
  assert.lengthOf(shipments, 1)
  assert.lengthOf(notifications, 1)
})
```

### Performance Testing for Actions

```typescript
test('processes large batch efficiently', async ({ assert }) => {
  // Create test data
  const users = await UserFactory.createMany(100)
  
  const startTime = Date.now()
  const action = new BulkProcessUsersAction()
  
  await action.handle({
    userIds: users.map(u => u.id),
    operation: 'activate'
  })
  
  const duration = Date.now() - startTime
  
  // Performance assertion
  assert.isBelow(duration, 5000) // Should complete within 5 seconds
  
  // Verify all users were processed
  const activeUsers = await User.query()
    .whereIn('id', users.map(u => u.id))
    .where('is_active', true)
  
  assert.lengthOf(activeUsers, 100)
})
```

## When to Use Actions

### Use Actions For:
- Complex business logic that spans multiple models
- Operations that involve external services
- Workflows that require multiple steps
- Business rules validation
- Operations that need to be reusable across different controllers

### Don't Use Actions For:
- Simple CRUD operations (use repositories instead)
- Single model queries (use model methods)
- View-only data formatting (use presenters/transformers)
- Simple validations (use validators)

## Directory Structure

Organize actions by domain:

```
app/actions/
├── auth/
│   ├── register_user_action.ts
│   ├── login_user_action.ts
│   └── reset_password_action.ts
├── orders/
│   ├── create_order_action.ts
│   ├── process_payment_action.ts
│   └── ship_order_action.ts
└── notifications/
    ├── send_email_action.ts
    └── send_sms_action.ts
```

## Creating New Actions

While there's no built-in command for actions, follow this template:

```typescript
// app/actions/domain/example_action.ts
export interface ExamplePayload {
  // Define input structure
}

export interface ExampleResult {
  // Define output structure
}

export default class ExampleAction {
  constructor(
    // Inject dependencies
  ) {}

  async handle(payload: ExamplePayload): Promise<ExampleResult> {
    // 1. Validate business rules
    // 2. Execute core logic
    // 3. Handle side effects
    // 4. Return result
  }
}
```

## Best Practices

1. **Keep actions focused** - One action, one responsibility
2. **Use dependency injection** - Don't instantiate dependencies directly
3. **Return meaningful results** - Actions should return data, not HTTP responses
4. **Handle errors gracefully** - Throw business exceptions, not generic errors
5. **Make actions testable** - Inject all dependencies, avoid static calls
6. **Document complex logic** - Add comments for non-obvious business rules
7. **Use TypeScript strictly** - Define all input/output types explicitly