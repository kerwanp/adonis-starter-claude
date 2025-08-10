# AGENTS.md - Middleware Documentation

## Middleware Overview

This directory contains HTTP middleware for the AdonisJS application. Middleware functions run during the request lifecycle and can modify requests, responses, or control the execution flow.

## Middleware Principles

### Purpose
- Intercept and process HTTP requests before they reach route handlers
- Authenticate and authorize users
- Parse request bodies and validate input
- Add security headers and CORS policies
- Handle cross-cutting concerns like logging, rate limiting

### Execution Order
Middleware executes in a specific order based on how it's registered:
1. **Server middleware** - Runs on ALL HTTP requests (even unmatched routes)
2. **Router middleware** - Runs only on requests with registered routes
3. **Named middleware** - Runs only when explicitly applied to routes

## Middleware Structure

### Basic Middleware Pattern
```typescript
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class ExampleMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    // Before logic - runs before the route handler
    console.log('Before request processing')
    
    // Call next to continue the request
    const response = await next()
    
    // After logic - runs after the route handler
    console.log('After request processing')
    
    return response
  }
}
```

### Middleware with Options
```typescript
interface MiddlewareOptions {
  enabled?: boolean
  logLevel?: 'debug' | 'info' | 'warn' | 'error'
}

export default class ConfigurableMiddleware {
  async handle(
    ctx: HttpContext, 
    next: NextFn, 
    options: MiddlewareOptions = {}
  ) {
    const { enabled = true, logLevel = 'info' } = options
    
    if (!enabled) {
      return next()
    }
    
    // Middleware logic with configuration
    ctx.logger[logLevel]('Processing request')
    
    return next()
  }
}
```

## Built-in Middleware Stack

### Server Middleware (Global)
Applied to ALL requests in `start/kernel.ts`:

```typescript
server.use([
  () => import('#middleware/container_bindings_middleware'),  // IoC container bindings
  () => import('@adonisjs/static/static_middleware'),         // Static file serving
  () => import('@adonisjs/cors/cors_middleware'),             // CORS headers
  () => import('@adonisjs/vite/vite_middleware'),             // Vite HMR integration
  () => import('@adonisjs/inertia/inertia_middleware'),       // Inertia.js integration
])
```

### Router Middleware
Applied to requests with registered routes:

```typescript
router.use([
  () => import('@adonisjs/core/bodyparser_middleware'),       // Parse request body
  () => import('@adonisjs/session/session_middleware'),       // Session management
  () => import('@adonisjs/shield/shield_middleware'),         // Security headers
  () => import('@adonisjs/auth/initialize_auth_middleware'),  // Auth initialization
])
```

### Named Middleware
Applied explicitly to specific routes:

```typescript
export const middleware = router.named({
  guest: () => import('#middleware/guest_middleware'),        // Unauthenticated users only
  auth: () => import('#middleware/auth_middleware'),          // Authenticated users only
})
```

## Authentication Middleware

### Auth Middleware
Protects routes requiring authentication:

```typescript
export default class AuthMiddleware {
  redirectTo = '/login'

  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: { guards?: (keyof Authenticators)[] } = {}
  ) {
    await ctx.auth.authenticateUsing(options.guards, { 
      loginRoute: this.redirectTo 
    })
    return next()
  }
}
```

Usage in routes:
```typescript
// Protect single route
router.get('/dashboard', [DashboardController, 'index']).use(middleware.auth())

// Protect route group
router.group(() => {
  router.get('/profile', [ProfileController, 'show'])
  router.put('/profile', [ProfileController, 'update'])
}).use(middleware.auth())

// Use specific guards
router.get('/admin', [AdminController, 'index'])
  .use(middleware.auth({ guards: ['web'] }))
```

### Guest Middleware
Prevents authenticated users from accessing auth pages:

```typescript
export default class GuestMiddleware {
  redirectTo = '/'

  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: { guards?: (keyof Authenticators)[] } = {}
  ) {
    for (let guard of options.guards || [ctx.auth.defaultGuard]) {
      if (await ctx.auth.use(guard).check()) {
        return ctx.response.redirect(this.redirectTo, true)
      }
    }
    return next()
  }
}
```

Usage:
```typescript
// Redirect authenticated users away from login/register
router.get('/login', [AuthController, 'showLogin']).use(middleware.guest())
router.get('/register', [AuthController, 'showRegister']).use(middleware.guest())
```

## Creating Custom Middleware

### Basic Custom Middleware
```typescript
// app/middleware/logging_middleware.ts
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class LoggingMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const start = Date.now()
    
    ctx.logger.info('Request started', {
      method: ctx.request.method(),
      url: ctx.request.url(),
      ip: ctx.request.ip()
    })
    
    const response = await next()
    
    const duration = Date.now() - start
    ctx.logger.info('Request completed', {
      status: ctx.response.getStatus(),
      duration: `${duration}ms`
    })
    
    return response
  }
}
```

### Validation Middleware
```typescript
// app/middleware/api_validation_middleware.ts
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class ApiValidationMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    // Validate API key
    const apiKey = ctx.request.header('x-api-key')
    
    if (!apiKey) {
      return ctx.response.status(401).json({
        error: 'API key required'
      })
    }
    
    if (!this.isValidApiKey(apiKey)) {
      return ctx.response.status(403).json({
        error: 'Invalid API key'
      })
    }
    
    // Add API client info to context
    ctx.apiClient = await this.getApiClient(apiKey)
    
    return next()
  }
  
  private async isValidApiKey(key: string): Promise<boolean> {
    // Validate API key logic
    return key === 'valid-api-key'
  }
  
  private async getApiClient(key: string) {
    // Get API client details
    return { id: 1, name: 'Test Client' }
  }
}
```

### Rate Limiting Middleware
```typescript
// app/middleware/rate_limit_middleware.ts
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

interface RateLimitOptions {
  maxRequests?: number
  windowMs?: number
}

export default class RateLimitMiddleware {
  private requests = new Map<string, number[]>()
  
  async handle(
    ctx: HttpContext, 
    next: NextFn,
    options: RateLimitOptions = {}
  ) {
    const { maxRequests = 100, windowMs = 60000 } = options // 100 requests per minute
    const clientId = this.getClientId(ctx)
    const now = Date.now()
    
    // Get client's request history
    const clientRequests = this.requests.get(clientId) || []
    
    // Remove requests outside the time window
    const validRequests = clientRequests.filter(time => now - time < windowMs)
    
    if (validRequests.length >= maxRequests) {
      const resetTime = validRequests[0] + windowMs
      
      ctx.response.header('X-RateLimit-Limit', maxRequests.toString())
      ctx.response.header('X-RateLimit-Remaining', '0')
      ctx.response.header('X-RateLimit-Reset', Math.ceil(resetTime / 1000).toString())
      
      return ctx.response.status(429).json({
        error: 'Rate limit exceeded',
        retryAfter: Math.ceil((resetTime - now) / 1000)
      })
    }
    
    // Add current request
    validRequests.push(now)
    this.requests.set(clientId, validRequests)
    
    // Add rate limit headers
    ctx.response.header('X-RateLimit-Limit', maxRequests.toString())
    ctx.response.header('X-RateLimit-Remaining', (maxRequests - validRequests.length).toString())
    
    return next()
  }
  
  private getClientId(ctx: HttpContext): string {
    return ctx.request.ip() || 'unknown'
  }
}
```

### Error Handling Middleware
```typescript
// app/middleware/error_handling_middleware.ts
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class ErrorHandlingMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    try {
      return await next()
    } catch (error) {
      // Log error
      ctx.logger.error('Middleware caught error', {
        error: error.message,
        stack: error.stack,
        url: ctx.request.url(),
        method: ctx.request.method()
      })
      
      // Handle different error types
      if (error.code === 'E_VALIDATION_ERROR') {
        return ctx.response.status(422).json({
          error: 'Validation failed',
          messages: error.messages
        })
      }
      
      if (error.status && error.status < 500) {
        return ctx.response.status(error.status).json({
          error: error.message
        })
      }
      
      // Generic server error
      return ctx.response.status(500).json({
        error: 'Internal server error'
      })
    }
  }
}
```

## Registering Middleware

### Global Middleware
Register in `start/kernel.ts`:

```typescript
// Server middleware (runs on all requests)
server.use([
  () => import('#middleware/logging_middleware'),
])

// Router middleware (runs on matched routes)
router.use([
  () => import('#middleware/error_handling_middleware'),
])
```

### Named Middleware
Register named middleware for specific routes:

```typescript
// In start/kernel.ts
export const middleware = router.named({
  auth: () => import('#middleware/auth_middleware'),
  guest: () => import('#middleware/guest_middleware'),
  rateLimit: () => import('#middleware/rate_limit_middleware'),
  apiAuth: () => import('#middleware/api_validation_middleware'),
})
```

### Route-Specific Usage
```typescript
// Single middleware
router.get('/api/users', [UsersController, 'index'])
  .use(middleware.apiAuth())

// Multiple middleware
router.post('/api/posts', [PostsController, 'store'])
  .use([
    middleware.auth(),
    middleware.rateLimit({ maxRequests: 10, windowMs: 60000 })
  ])

// Group middleware
router.group(() => {
  router.get('/dashboard', [DashboardController, 'index'])
  router.get('/profile', [ProfileController, 'show'])
}).use(middleware.auth())

// API routes with rate limiting
router.group(() => {
  router.get('/users', [ApiUsersController, 'index'])
  router.post('/users', [ApiUsersController, 'store'])
}).prefix('/api').use([
  middleware.apiAuth(),
  middleware.rateLimit({ maxRequests: 1000, windowMs: 60000 })
])
```

## Middleware Testing

### Testing Authentication Middleware
```typescript
import { test } from '@japa/runner'
import { HttpContext } from '@adonisjs/core/http'
import AuthMiddleware from '#middleware/auth_middleware'

test.group('Auth Middleware', () => {
  test('redirects unauthenticated user to login', async ({ assert }) => {
    const ctx = createHttpContext()
    const middleware = new AuthMiddleware()
    
    // Mock unauthenticated state
    ctx.auth.authenticateUsing = () => {
      throw new Error('Unauthenticated')
    }
    
    await assert.rejects(
      () => middleware.handle(ctx, async () => {}),
      'Unauthenticated'
    )
  })
  
  test('allows authenticated user to proceed', async ({ assert }) => {
    const ctx = createHttpContext()
    const middleware = new AuthMiddleware()
    let nextCalled = false
    
    // Mock authenticated state
    ctx.auth.authenticateUsing = async () => {
      ctx.auth.user = { id: 1, email: 'user@example.com' }
    }
    
    await middleware.handle(ctx, async () => {
      nextCalled = true
    })
    
    assert.isTrue(nextCalled)
  })
})
```

### Testing Custom Middleware
```typescript
test.group('Rate Limit Middleware', () => {
  test('allows requests within limit', async ({ assert }) => {
    const middleware = new RateLimitMiddleware()
    const ctx = createHttpContext()
    let nextCalled = false
    
    await middleware.handle(ctx, async () => {
      nextCalled = true
    }, { maxRequests: 5, windowMs: 60000 })
    
    assert.isTrue(nextCalled)
    assert.equal(ctx.response.getHeader('x-ratelimit-remaining'), '4')
  })
  
  test('blocks requests exceeding limit', async ({ assert }) => {
    const middleware = new RateLimitMiddleware()
    const ctx = createHttpContext()
    
    // Make requests up to the limit
    for (let i = 0; i < 5; i++) {
      await middleware.handle(ctx, async () => {}, { maxRequests: 5 })
    }
    
    // Next request should be blocked
    await middleware.handle(ctx, async () => {}, { maxRequests: 5 })
    
    assert.equal(ctx.response.getStatus(), 429)
  })
})
```

### Functional Testing with Middleware
```typescript
test.group('Protected Routes', () => {
  test('dashboard requires authentication', async ({ client }) => {
    const response = await client.get('/dashboard')
    
    response.assertStatus(302)
    response.assertRedirectsTo('/login')
  })
  
  test('authenticated user can access dashboard', async ({ client }) => {
    const user = await UserFactory.create()
    
    const response = await client
      .get('/dashboard')
      .loginAs(user)
    
    response.assertStatus(200)
  })
})
```

## Security Considerations

### Input Validation
```typescript
export default class SecurityMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    // Validate content type for POST requests
    if (ctx.request.method() === 'POST') {
      const contentType = ctx.request.header('content-type')
      if (!contentType || !this.isAllowedContentType(contentType)) {
        return ctx.response.status(415).json({
          error: 'Unsupported content type'
        })
      }
    }
    
    return next()
  }
  
  private isAllowedContentType(contentType: string): boolean {
    const allowed = [
      'application/json',
      'application/x-www-form-urlencoded',
      'multipart/form-data'
    ]
    return allowed.some(type => contentType.includes(type))
  }
}
```

### CORS Configuration
```typescript
export default class CustomCorsMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const origin = ctx.request.header('origin')
    
    if (this.isAllowedOrigin(origin)) {
      ctx.response.header('Access-Control-Allow-Origin', origin)
      ctx.response.header('Access-Control-Allow-Credentials', 'true')
    }
    
    if (ctx.request.method() === 'OPTIONS') {
      ctx.response.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
      ctx.response.header('Access-Control-Allow-Headers', 'Content-Type,Authorization')
      return ctx.response.status(200).send('')
    }
    
    return next()
  }
  
  private isAllowedOrigin(origin?: string): boolean {
    const allowed = ['http://localhost:3000', 'https://yourdomain.com']
    return origin ? allowed.includes(origin) : false
  }
}
```

## Performance Considerations

### Async Operations
```typescript
export default class CacheMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const cacheKey = this.getCacheKey(ctx)
    
    // Try to get cached response
    const cached = await this.getFromCache(cacheKey)
    if (cached) {
      return ctx.response.json(cached)
    }
    
    // Process request
    const response = await next()
    
    // Cache successful responses
    if (ctx.response.getStatus() === 200) {
      await this.saveToCache(cacheKey, response.body)
    }
    
    return response
  }
  
  private getCacheKey(ctx: HttpContext): string {
    return `${ctx.request.method()}:${ctx.request.url()}`
  }
  
  private async getFromCache(key: string): Promise<any> {
    // Implementation depends on cache provider (Redis, etc.)
    return null
  }
  
  private async saveToCache(key: string, data: any): Promise<void> {
    // Implementation depends on cache provider
  }
}
```

## Best Practices

### 1. Keep Middleware Focused
Each middleware should have a single responsibility:

```typescript
// Good: Single purpose
export default class AuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    await ctx.auth.authenticateUsing()
    return next()
  }
}

// Avoid: Multiple responsibilities
export default class AuthAndLoggingMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    // Authentication logic
    await ctx.auth.authenticateUsing()
    
    // Logging logic - should be separate middleware
    ctx.logger.info('User authenticated')
    
    return next()
  }
}
```

### 2. Handle Errors Gracefully
```typescript
export default class SafeMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    try {
      // Middleware logic that might fail
      await this.performOperation()
      return next()
    } catch (error) {
      // Log error but don't block request
      ctx.logger.error('Middleware error', { error: error.message })
      return next() // Continue processing
    }
  }
}
```

### 3. Use TypeScript Properly
```typescript
interface CustomOptions {
  enabled: boolean
  timeout: number
}

export default class TypedMiddleware {
  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: CustomOptions = { enabled: true, timeout: 5000 }
  ) {
    if (!options.enabled) {
      return next()
    }
    
    // Type-safe option usage
    const timeoutMs = options.timeout
    
    return next()
  }
}
```

### 4. Document Complex Logic
```typescript
export default class ComplexMiddleware {
  /**
   * Handles request transformation based on client type
   * 
   * - Mobile clients get compressed responses
   * - Desktop clients get full responses  
   * - API clients get JSON format
   */
  async handle(ctx: HttpContext, next: NextFn) {
    const clientType = this.detectClientType(ctx)
    
    // Set response format based on client
    switch (clientType) {
      case 'mobile':
        ctx.response.header('X-Compress', 'true')
        break
      case 'api':
        ctx.response.header('Content-Type', 'application/json')
        break
    }
    
    return next()
  }
}
```

### 5. Test Thoroughly
- Test both success and failure scenarios
- Mock external dependencies
- Test middleware options and configuration
- Include integration tests with actual routes

## Creating New Middleware

Use the Ace CLI to generate middleware:

```bash
# Create basic middleware
node ace make:middleware MiddlewareName

# Create middleware in subdirectory
node ace make:middleware auth/PermissionMiddleware
```

Template for new middleware:
```typescript
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class ExampleMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    // Before logic
    
    const response = await next()
    
    // After logic
    
    return response
  }
}
```

## Troubleshooting

### Common Issues

1. **Middleware not executing**: Check registration order in `start/kernel.ts`
2. **Infinite redirects**: Ensure middleware conditions don't create loops
3. **Performance issues**: Avoid heavy operations in frequently used middleware
4. **Type errors**: Import correct types from AdonisJS packages
5. **Testing failures**: Mock HTTP context and dependencies properly

### Debugging Middleware
```typescript
export default class DebugMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    console.log('Middleware stack:', ctx.request.middlewareStack)
    console.log('Current middleware:', this.constructor.name)
    
    const start = Date.now()
    const response = await next()
    const duration = Date.now() - start
    
    console.log(`${this.constructor.name} took ${duration}ms`)
    
    return response
  }
}
```