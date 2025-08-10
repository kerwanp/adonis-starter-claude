# AGENTS.md - Exceptions Documentation

## Exceptions Overview

This directory contains custom exception classes for the AdonisJS application. Exceptions provide structured error handling, proper HTTP status codes, and meaningful error messages for both API responses and user-facing pages.

## Exception Principles

### Purpose

- Provide meaningful error messages to users and API consumers
- Standardize error handling across the application
- Map business logic errors to appropriate HTTP status codes
- Enable proper error logging and monitoring
- Support both JSON API responses and HTML error pages

### Exception Hierarchy

- All custom exceptions should extend AdonisJS's `Exception` class
- Create specific exception classes for different error scenarios
- Group related exceptions by domain (auth, validation, business logic, etc.)

## Basic Exception Structure

### Simple Exception

```typescript
import { Exception } from '@adonisjs/core/exceptions'

export default class UserNotFoundException extends Exception {
  static status = 404
  static code = 'USER_NOT_FOUND'
  static message = 'User not found'
}
```

### Exception with Dynamic Messages

```typescript
export default class ValidationException extends Exception {
  static status = 422
  static code = 'VALIDATION_ERROR'

  constructor(
    message: string,
    public errors: Record<string, string[]> = {}
  ) {
    super(message)
  }
}
```

## Common Exception Types

### Authentication Exceptions

```typescript
export default class UnauthorizedException extends Exception {
  static status = 401
  static code = 'UNAUTHORIZED'
  static message = 'Authentication required'
}

export default class ForbiddenException extends Exception {
  static status = 403
  static code = 'FORBIDDEN'
  static message = 'Access denied'

  constructor(message?: string, public requiredPermission?: string) {
    super(message || ForbiddenException.message)
  }
}
```

### Business Logic Exceptions

```typescript
export default class InsufficientFundsException extends Exception {
  static status = 400
  static code = 'INSUFFICIENT_FUNDS'
  static message = 'Insufficient funds for this operation'

  constructor(
    public availableAmount: number,
    public requiredAmount: number
  ) {
    super(`Insufficient funds. Available: ${availableAmount}, Required: ${requiredAmount}`)
  }
}

export default class OrderAlreadyProcessedException extends Exception {
  static status = 409
  static code = 'ORDER_ALREADY_PROCESSED'
  static message = 'Order has already been processed'

  constructor(
    public orderId: string,
    public currentStatus: string
  ) {
    super(`Order ${orderId} is already in ${currentStatus} status`)
  }
}
```

### Resource Exceptions

```typescript
export default class ResourceNotFoundException extends Exception {
  static status = 404
  static code = 'RESOURCE_NOT_FOUND'

  constructor(
    public resourceType: string,
    public identifier: string | number
  ) {
    super(`${resourceType} with identifier '${identifier}' not found`)
  }
}

export default class DuplicateResourceException extends Exception {
  static status = 409
  static code = 'DUPLICATE_RESOURCE'

  constructor(
    public resourceType: string,
    public conflictingField: string,
    public value: string
  ) {
    super(`${resourceType} with ${conflictingField} '${value}' already exists`)
  }
}
```

### External Service Exceptions

```typescript
export default class ExternalServiceException extends Exception {
  static status = 502
  static code = 'EXTERNAL_SERVICE_ERROR'

  constructor(
    public serviceName: string,
    public originalError: Error,
    message?: string
  ) {
    super(message || `External service '${serviceName}' is unavailable`)
  }
}

export default class PaymentProcessingException extends Exception {
  static status = 402
  static code = 'PAYMENT_PROCESSING_ERROR'

  constructor(
    public paymentMethod: string,
    public gatewayError?: string
  ) {
    super(`Payment processing failed for ${paymentMethod}`)
  }
}
```

## Exception Properties

### Exception Structure

```typescript
export default class BaseApiException extends Exception {
  // Exception properties for structured error information
  public readonly context?: Record<string, any>
  public readonly details?: Record<string, any>
  
  constructor(
    message: string,
    context?: Record<string, any>,
    details?: Record<string, any>
  ) {
    super(message)
    this.context = context
    this.details = details
  }
}
```

### Exception Chaining

```typescript
export default class DatabaseConnectionException extends Exception {
  static status = 503
  static code = 'DATABASE_CONNECTION_ERROR'

  constructor(
    public operation: string,
    public cause?: Error
  ) {
    super(`Database connection failed during ${operation}`)
    this.cause = cause
  }
}
```

### Contextual Error Information

```typescript
export default class RateLimitException extends Exception {
  static status = 429
  static code = 'RATE_LIMIT_EXCEEDED'

  constructor(
    public limit: number,
    public windowInSeconds: number,
    public retryAfter: number
  ) {
    super(`Rate limit exceeded. Limit: ${limit} requests per ${windowInSeconds} seconds`)
  }
}
```

## Exception Usage in Controllers

### Throwing Exceptions

```typescript
import UserNotFoundException from '#exceptions/user_not_found_exception'
import ForbiddenException from '#exceptions/forbidden_exception'

export default class UsersController {
  async show({ params, response }: HttpContext) {
    const user = await User.find(params.id)
    
    if (!user) {
      throw new UserNotFoundException()
    }
    
    return response.json(user)
  }

  async update({ params, auth, request }: HttpContext) {
    const user = await User.findOrFail(params.id)
    const currentUser = auth.getUserOrFail()
    
    if (user.id !== currentUser.id && !currentUser.isAdmin) {
      throw new ForbiddenException('You can only update your own profile', 'user:update')
    }
    
    const data = await request.validateUsing(updateUserValidator)
    user.merge(data)
    await user.save()
    
    return user
  }
}
```

### Exception in Actions

```typescript
import InsufficientFundsException from '#exceptions/insufficient_funds_exception'
import OrderAlreadyProcessedException from '#exceptions/order_already_processed_exception'

export default class ProcessPaymentAction {
  async handle(payload: PaymentPayload): Promise<Payment> {
    const user = await User.findOrFail(payload.userId)
    const order = await Order.findOrFail(payload.orderId)
    
    // Check order status
    if (order.status !== 'pending') {
      throw new OrderAlreadyProcessedException(order.id, order.status)
    }
    
    // Check user balance
    if (user.balance < order.total) {
      throw new InsufficientFundsException(user.balance, order.total)
    }
    
    // Process payment logic...
    return payment
  }
}
```

## Global Exception Handler

### Custom Exception Handler

```typescript
// app/exceptions/handler.ts
import { HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'

export default class Handler extends ExceptionHandler {
  protected debug = !this.app.inProduction
  protected renderStatusPages = this.app.inProduction

  async report(error: unknown, ctx: HttpContext): Promise<void> {
    // Don't report client errors (4xx)
    if (this.isClientError(error)) {
      return
    }
    
    // Log server errors
    logger.error('Unhandled exception', {
      error: error.message,
      stack: error.stack,
      url: ctx.request.url(),
      method: ctx.request.method(),
      userAgent: ctx.request.header('user-agent'),
      ip: ctx.request.ip()
    })
    
    // Report to external service in production
    if (this.app.inProduction) {
      await this.reportToExternalService(error, ctx)
    }
  }

  private isClientError(error: any): boolean {
    return error?.status >= 400 && error?.status < 500
  }

  private async reportToExternalService(error: unknown, ctx: HttpContext) {
    // Integration with error tracking services like Sentry, Bugsnag, etc.
  }
}
```

## Testing Exceptions

### Testing Exception Throwing

```typescript
import { test } from '@japa/runner'
import UserNotFoundException from '#exceptions/user_not_found_exception'
import { UserFactory } from '#database/factories/user_factory'

test.group('User Exceptions', () => {
  test('throws UserNotFoundException when user does not exist', async ({ assert }) => {
    await assert.rejects(
      () => User.findOrFail(999),
      UserNotFoundException
    )
  })

  test('exception contains proper error details', async ({ assert }) => {
    try {
      await User.findOrFail(999)
    } catch (error) {
      assert.instanceOf(error, UserNotFoundException)
      assert.equal(error.status, 404)
      assert.equal(error.code, 'USER_NOT_FOUND')
      assert.equal(error.message, 'User not found')
    }
  })
})
```

### Testing Exception Handlers

```typescript
test.group('Exception Handlers', () => {
  test('returns JSON response for API requests', async ({ client }) => {
    const response = await client
      .get('/api/users/999')
      .header('Accept', 'application/json')
      .expectStatus(404)

    response.assertBodyContains({
      error: {
        code: 'USER_NOT_FOUND',
        message: 'User not found',
        status: 404
      }
    })
  })

  test('redirects to login for unauthenticated HTML requests', async ({ client }) => {
    const response = await client
      .get('/dashboard')
      .header('Accept', 'text/html')
      .expectStatus(302)

    response.assertRedirectsTo('/login')
  })
})
```

### Mocking Exceptions in Tests

```typescript
test('handles external service failures gracefully', async ({ assert }) => {
  // Mock external service to throw exception
  const mockPaymentService = {
    processPayment: () => {
      throw new PaymentProcessingException('credit_card', 'Invalid card number')
    }
  }

  const action = new ProcessPaymentAction()
  action.paymentService = mockPaymentService

  await assert.rejects(
    () => action.handle(paymentPayload),
    PaymentProcessingException
  )
})
```

## Exception Organization

### Directory Structure

```
app/exceptions/
├── handler.ts                          // Global exception handler
├── base/
│   ├── base_api_exception.ts          // Base class for API exceptions
│   └── base_business_exception.ts     // Base class for business logic exceptions
├── auth/
│   ├── unauthorized_exception.ts      // 401 errors
│   ├── forbidden_exception.ts         // 403 errors
│   └── token_expired_exception.ts     // Token expiration
├── validation/
│   ├── validation_exception.ts        // Validation errors
│   └── file_validation_exception.ts   // File upload validation
├── business/
│   ├── insufficient_funds_exception.ts // Business rule violations
│   ├── order_processing_exception.ts  // Order-related errors
│   └── inventory_exception.ts         // Inventory-related errors
├── external/
│   ├── payment_service_exception.ts   // Payment gateway errors
│   ├── email_service_exception.ts     // Email service errors
│   └── api_integration_exception.ts   // Third-party API errors
└── system/
    ├── database_exception.ts          // Database connection errors
    ├── cache_exception.ts             // Cache-related errors
    └── file_system_exception.ts       // File system errors
```

## HTTP Status Code Guidelines

### 4xx Client Errors

- **400 Bad Request** - Invalid request format or parameters
- **401 Unauthorized** - Authentication required
- **403 Forbidden** - Authenticated but not authorized
- **404 Not Found** - Resource doesn't exist
- **409 Conflict** - Resource state conflict (duplicate, etc.)
- **422 Unprocessable Entity** - Validation errors
- **429 Too Many Requests** - Rate limiting

### 5xx Server Errors

- **500 Internal Server Error** - Unhandled application errors
- **502 Bad Gateway** - External service errors
- **503 Service Unavailable** - Temporary service unavailability
- **504 Gateway Timeout** - External service timeouts

## Best Practices

### Exception Design

1. **Be specific** - Create dedicated exceptions for different scenarios
2. **Include context** - Provide relevant data in exception properties
3. **Proper status codes** - Use appropriate HTTP status codes
4. **Meaningful messages** - Write clear, user-friendly error messages
5. **Don't expose internals** - Hide sensitive implementation details

### Error Messages

```typescript
// Good: User-friendly and actionable
throw new InsufficientFundsException(
  'Insufficient funds. Please add money to your account or use a different payment method.'
)

// Avoid: Technical and confusing
throw new Error('FK_CONSTRAINT_VIOLATION: users.balance < order.total')
```

### Security Considerations

```typescript
export default class AuthenticationException extends Exception {
  constructor() {
    // Don't expose whether user exists or not
    super('Invalid email or password')
  }
  
  static status = 401
  static code = 'AUTHENTICATION_FAILED'
}
```

### Performance

```typescript
export default class DatabaseException extends Exception {
  public readonly operation: string
  public readonly causeMessage: string
  
  constructor(operation: string, cause: Error) {
    super(`Database operation '${operation}' failed`)
    
    // Don't store large objects that might cause memory leaks
    this.operation = operation
    this.causeMessage = cause.message
    // Don't store: this.cause = cause (might contain circular references)
  }
}
```

### Logging and Monitoring

```typescript
export default class CriticalBusinessException extends Exception {
  static status = 500
  static code = 'CRITICAL_BUSINESS_ERROR'
  
  constructor(
    message: string,
    public context?: Record<string, any>
  ) {
    super(message)
  }
  
  getContext(): Record<string, any> {
    return {
      exception: this.constructor.name,
      message: this.message,
      context: this.context,
      timestamp: new Date().toISOString()
    }
  }
}
```

## Creating New Exceptions

### Command Line Generation

```bash
# Create basic exception
node ace make:exception UserNotFoundException

# Create exception in subdirectory
node ace make:exception auth/ForbiddenException
```

### Manual Creation Template

```typescript
import { Exception } from '@adonisjs/core/exceptions'

export default class [ExceptionName] extends Exception {
  static status = [HTTP_STATUS_CODE]
  static code = '[ERROR_CODE]'
  static message = '[DEFAULT_MESSAGE]'

  constructor(customMessage?: string) {
    super(customMessage || [ExceptionName].message)
  }
}
```

## Integration with Frontend

### Frontend Error Display

```typescript
// React component error handling
const handleSubmit = async (data) => {
  try {
    await router.post('/users', data)
  } catch (error) {
    if (error.response?.status === 422) {
      setErrors(error.response.data.errors)
    } else {
      setGlobalError(error.response.data.error.message)
    }
  }
}
```

