# AGENTS.md - Application Bootstrap Documentation

## Bootstrap Overview

This directory contains files that bootstrap and configure the AdonisJS application at startup. These files define how the application initializes, registers middleware, validates environment variables, and sets up routing.

## Bootstrap Principles

### Purpose
- Initialize the application and its services
- Register global middleware and service providers
- Define HTTP routes and their handlers
- Validate environment variables at startup
- Configure the application kernel and request lifecycle

### Startup Sequence
1. **Environment Validation** (`env.ts`) - Validates and loads environment variables
2. **Kernel Configuration** (`kernel.ts`) - Registers middleware and error handlers
3. **Route Registration** (`routes.ts`) - Defines HTTP routes and their handlers

## Core Bootstrap Files

### Environment Variables (`env.ts`)
Validates and provides type-safe access to environment variables:

```typescript
import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),
  
  // Database configuration
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),
  
  // Session configuration
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory'] as const),
  
  // Optional service configurations
  REDIS_HOST: Env.schema.string.optional({ format: 'host' }),
  REDIS_PORT: Env.schema.number.optional(),
  MAIL_DRIVER: Env.schema.enum(['smtp', 'ses'] as const).optional(),
})
```

Key features:
- **Type Safety**: Environment variables have TypeScript types
- **Validation**: Invalid values cause startup failures
- **Format Validation**: URLs, emails, hosts are validated
- **Optional Variables**: Some variables can be optional with defaults

### HTTP Kernel (`kernel.ts`)
Configures the HTTP server, middleware stack, and error handling:

```typescript
import router from '@adonisjs/core/services/router'
import server from '@adonisjs/core/services/server'

// Global error handler
server.errorHandler(() => import('#exceptions/handler'))

// Server middleware (runs on all requests)
server.use([
  () => import('#middleware/container_bindings_middleware'),
  () => import('@adonisjs/static/static_middleware'),
  () => import('@adonisjs/cors/cors_middleware'),
  () => import('@adonisjs/vite/vite_middleware'),
  () => import('@adonisjs/inertia/inertia_middleware'),
])

// Router middleware (runs on matched routes)
router.use([
  () => import('@adonisjs/core/bodyparser_middleware'),
  () => import('@adonisjs/session/session_middleware'),
  () => import('@adonisjs/shield/shield_middleware'),
  () => import('@adonisjs/auth/initialize_auth_middleware'),
])

// Named middleware for specific routes
export const middleware = router.named({
  guest: () => import('#middleware/guest_middleware'),
  auth: () => import('#middleware/auth_middleware'),
  admin: () => import('#middleware/admin_middleware'),
})
```

Middleware execution order:
1. **Server middleware**: Applies to all requests (even 404s)
2. **Router middleware**: Applies only to matched routes
3. **Named middleware**: Applied explicitly to specific routes

### Routes Definition (`routes.ts`)
Defines HTTP routes, their handlers, and associated middleware:

```typescript
import router from '@adonisjs/core/services/router'
import { middleware } from './kernel.js'

// Controller imports (lazy loaded)
const HomeController = () => import('#controllers/home_controller')
const AuthController = () => import('#controllers/auth_controller')
const PostsController = () => import('#controllers/posts_controller')

// Public routes
router.get('/', [HomeController, 'index']).as('home')

// Authentication routes (guest users only)
router
  .group(() => {
    router.get('/register', [AuthController, 'register']).as('register')
    router.post('/register', [AuthController, 'register'])
    router.get('/login', [AuthController, 'login']).as('login')
    router.post('/login', [AuthController, 'login'])
  })
  .use(middleware.guest())

// Protected routes (authenticated users only)
router
  .group(() => {
    router.get('/dashboard', [HomeController, 'dashboard']).as('dashboard')
    router.get('/profile', [AuthController, 'profile']).as('profile')
    router.put('/profile', [AuthController, 'updateProfile'])
  })
  .use(middleware.auth())

// Logout route
router.post('/logout', [AuthController, 'logout']).use(middleware.auth()).as('logout')
```

## Advanced Routing Patterns

### Route Groups with Prefixes
```typescript
// API routes
router
  .group(() => {
    router.get('/users', [ApiUsersController, 'index'])
    router.post('/users', [ApiUsersController, 'store'])
    router.get('/users/:id', [ApiUsersController, 'show'])
    router.put('/users/:id', [ApiUsersController, 'update'])
    router.delete('/users/:id', [ApiUsersController, 'destroy'])
  })
  .prefix('/api/v1')
  .use(middleware.apiAuth())

// Admin routes
router
  .group(() => {
    router.get('/dashboard', [AdminController, 'dashboard'])
    router.resource('/users', AdminUsersController)
    router.resource('/posts', AdminPostsController)
  })
  .prefix('/admin')
  .use([middleware.auth(), middleware.admin()])
```

### Resource Routes
```typescript
// RESTful resource routes
router.resource('posts', PostsController)
// GET /posts (index)
// GET /posts/create (create)
// POST /posts (store)
// GET /posts/:id (show)
// GET /posts/:id/edit (edit)
// PUT/PATCH /posts/:id (update)
// DELETE /posts/:id (destroy)

// API resource (no create/edit forms)
router.resource('api/posts', ApiPostsController).apiOnly()

// Filtered resource routes
router.resource('posts', PostsController).only(['index', 'show', 'store'])
router.resource('posts', PostsController).except(['destroy'])
```

### Route Parameters and Constraints
```typescript
// Route parameters
router.get('/posts/:id', [PostsController, 'show'])
router.get('/users/:id/posts/:postId', [PostsController, 'userPost'])

// Optional parameters
router.get('/posts/:category?', [PostsController, 'index'])

// Parameter constraints
router.get('/posts/:id', [PostsController, 'show']).where('id', /^[0-9]+$/)
router.get('/users/:username', [UsersController, 'show']).where('username', /^[a-zA-Z0-9_]+$/)

// Multiple constraints
router
  .get('/archive/:year/:month', [PostsController, 'archive'])
  .where('year', /^[0-9]{4}$/)
  .where('month', /^[0-9]{1,2}$/)
```

### Named Routes and URL Generation
```typescript
// Named routes
router.get('/posts/:id', [PostsController, 'show']).as('posts.show')
router.get('/users/:id/edit', [UsersController, 'edit']).as('users.edit')

// Route helpers in controllers/views
const postUrl = router.makeUrl('posts.show', [postId])
const editUserUrl = router.makeUrl('users.edit', [userId])

// With query parameters
const searchUrl = router.makeUrl('posts.index', [], { search: 'nodejs' })
// Results in: /posts?search=nodejs
```

### Subdomain Routing
```typescript
// Subdomain routes
router
  .group(() => {
    router.get('/', [ApiController, 'index'])
    router.resource('users', ApiUsersController)
  })
  .domain('api.example.com')

// Dynamic subdomains
router
  .group(() => {
    router.get('/', [TenantController, 'dashboard'])
    router.resource('posts', TenantPostsController)
  })
  .domain(':tenant.example.com')
  .use(middleware.resolveTenant())
```

## Environment-Specific Bootstrap

### Development Bootstrap
```typescript
// start/dev.ts (loaded only in development)
import app from '@adonisjs/core/services/app'

if (app.inDev) {
  // Development-only routes
  router.get('/dev/mail-preview', [DevController, 'mailPreview'])
  router.get('/dev/logs', [DevController, 'logs'])
  
  // Development middleware
  router.use(async (ctx, next) => {
    console.log(`${ctx.request.method()} ${ctx.request.url()}`)
    return next()
  })
}
```

### Test Environment Bootstrap
```typescript
// start/test.ts (loaded only during tests)
import app from '@adonisjs/core/services/app'

if (app.inTest) {
  // Disable external services in tests
  process.env.MAIL_DRIVER = 'array'
  process.env.CACHE_DRIVER = 'memory'
  
  // Test-specific routes
  router.get('/test/reset-db', [TestController, 'resetDatabase'])
}
```

### Production Bootstrap
```typescript
// start/prod.ts (loaded only in production)
import app from '@adonisjs/core/services/app'

if (app.inProduction) {
  // Production-specific optimizations
  server.use([
    () => import('#middleware/compression_middleware'),
    () => import('#middleware/rate_limiting_middleware'),
  ])
  
  // Health check endpoint
  router.get('/health', async ({ response }) => {
    return response.json({ status: 'ok', timestamp: Date.now() })
  })
}
```

## Service Providers and Bindings

### Custom Service Providers
```typescript
// start/container.ts
import app from '@adonisjs/core/services/app'

// Register custom services
app.container.singleton('EmailService', () => {
  return new EmailService()
})

app.container.bind('PaymentService', () => {
  return new PaymentService(env.get('PAYMENT_API_KEY'))
})
```

### Container Bindings Middleware
```typescript
// app/middleware/container_bindings_middleware.ts
export default class ContainerBindingsMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    // Bind request-specific services
    ctx.containerResolver.bind('currentUser', () => ctx.auth.user)
    ctx.containerResolver.bind('requestId', () => ctx.request.id())
    
    return next()
  }
}
```

## Event System Bootstrap

### Event Listeners Registration
```typescript
// start/events.ts
import emitter from '@adonisjs/core/services/emitter'

// Register event listeners
emitter.on('user:registered', [UserRegisteredListener, 'handle'])
emitter.on('post:published', [PostPublishedListener, 'handle'])
emitter.on('order:completed', [OrderCompletedListener, 'handle'])

// Database events
emitter.on('db:query', ({ sql, duration }) => {
  if (duration > 1000) {
    console.warn(`Slow query detected: ${sql} (${duration}ms)`)
  }
})
```

### Global Event Handlers
```typescript
// start/events.ts
import logger from '@adonisjs/core/services/logger'

// Log all HTTP requests
emitter.on('http:request', ({ request }) => {
  logger.info('HTTP Request', {
    method: request.method(),
    url: request.url(),
    ip: request.ip()
  })
})

// Log uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { error: error.message, stack: error.stack })
  process.exit(1)
})

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection', { reason })
  process.exit(1)
})
```

## Database Bootstrap

### Database Connections
```typescript
// start/database.ts
import Database from '@adonisjs/lucid/services/db'

// Database event listeners
Database.on('db:query', ({ sql, bindings, duration }) => {
  if (app.inDev) {
    console.log(`Query: ${sql}`)
    console.log(`Bindings: ${JSON.stringify(bindings)}`)
    console.log(`Duration: ${duration}ms`)
  }
})

// Connection health checks
Database.on('db:error', (error) => {
  logger.error('Database error', error)
})
```

### Model Global Scopes
```typescript
// start/database.ts
import User from '#models/user'

// Apply global scopes
User.boot()
User.addGlobalScope('active', (builder) => {
  builder.where('is_active', true)
})

User.addGlobalScope('verified', (builder) => {
  builder.whereNotNull('email_verified_at')
})
```

## Security Bootstrap

### CORS Configuration
```typescript
// start/cors.ts
import cors from '@adonisjs/cors/services/main'

cors.setup({
  origin: (origin, callback) => {
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3333',
      'https://yourdomain.com'
    ]
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
})
```

### Rate Limiting Setup
```typescript
// start/limiter.ts
import limiter from '@adonisjs/limiter/services/main'

limiter.define('global', {
  store: 'redis',
  requests: 100,
  duration: '1 minute',
  blockDuration: '10 minutes'
})

limiter.define('auth', {
  requests: 5,
  duration: '1 minute',
  blockDuration: '15 minutes'
})
```

## Testing Bootstrap

### Test Environment Setup
```typescript
// start/test.ts
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'

if (app.inTest) {
  // Use in-memory database for tests
  process.env.DB_CONNECTION = 'sqlite'
  process.env.DB_DATABASE = ':memory:'
  
  // Disable external services
  process.env.MAIL_DRIVER = 'array'
  process.env.CACHE_DRIVER = 'memory'
  
  // Fast password hashing for tests
  process.env.HASH_DRIVER = 'fake'
  
  testUtils.httpServer(() => {
    return import('../bin/server.js')
  })
}
```

### Test Database Seeding
```typescript
// start/test.ts
import { BaseSeeder } from '@adonisjs/lucid/seeders'

export default class TestSeeder extends BaseSeeder {
  async run() {
    // Seed test data
    await UserFactory.createMany(10)
    await PostFactory.createMany(50)
  }
}
```

## Monitoring and Observability

### Request Tracing
```typescript
// start/tracing.ts
import { v4 as uuid } from 'uuid'

server.use(async (ctx, next) => {
  // Add request ID
  const requestId = ctx.request.header('x-request-id') || uuid()
  ctx.request.updateRawHeaders({ 'x-request-id': requestId })
  ctx.response.header('x-request-id', requestId)
  
  // Add to logger context
  ctx.logger = logger.child({ requestId })
  
  return next()
})
```

### Performance Monitoring
```typescript
// start/monitoring.ts
import { performance } from 'perf_hooks'

server.use(async (ctx, next) => {
  const start = performance.now()
  
  await next()
  
  const duration = performance.now() - start
  const statusCode = ctx.response.getStatus()
  
  // Log performance metrics
  logger.info('Request completed', {
    method: ctx.request.method(),
    url: ctx.request.url(),
    statusCode,
    duration: Math.round(duration),
    userAgent: ctx.request.header('user-agent')
  })
  
  // Alert on slow requests
  if (duration > 2000) {
    logger.warn('Slow request detected', {
      url: ctx.request.url(),
      duration: Math.round(duration)
    })
  }
})
```

## Best Practices

### 1. Organize Routes by Domain
```typescript
// routes/auth.ts
export default function authRoutes() {
  router
    .group(() => {
      router.get('/login', [AuthController, 'login'])
      router.post('/login', [AuthController, 'login'])
      router.get('/register', [AuthController, 'register'])
      router.post('/register', [AuthController, 'register'])
    })
    .use(middleware.guest())
}

// routes/dashboard.ts
export default function dashboardRoutes() {
  router
    .group(() => {
      router.get('/dashboard', [DashboardController, 'index'])
      router.get('/profile', [ProfileController, 'show'])
    })
    .prefix('/dashboard')
    .use(middleware.auth())
}

// start/routes.ts
import authRoutes from '#routes/auth'
import dashboardRoutes from '#routes/dashboard'

authRoutes()
dashboardRoutes()
```

### 2. Use Environment-Specific Logic
```typescript
// start/kernel.ts
import app from '@adonisjs/core/services/app'

// Development-only middleware
if (app.inDev) {
  server.use([
    () => import('#middleware/dev_logger_middleware')
  ])
}

// Production optimizations
if (app.inProduction) {
  server.use([
    () => import('#middleware/compression_middleware'),
    () => import('#middleware/security_headers_middleware')
  ])
}
```

### 3. Validate Critical Environment Variables
```typescript
// start/env.ts
export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  
  // Critical variables that must be present
  APP_KEY: Env.schema.string(),
  DB_CONNECTION: Env.schema.string(),
  
  // Optional with sensible defaults
  LOG_LEVEL: Env.schema.enum(['debug', 'info', 'warn', 'error']).optional(),
  
  // Environment-specific requirements
  REDIS_HOST: app.inProduction 
    ? Env.schema.string({ format: 'host' })
    : Env.schema.string.optional({ format: 'host' }),
})
```

### 4. Use Lazy Loading for Controllers
```typescript
// Good: Lazy loaded controllers
const PostsController = () => import('#controllers/posts_controller')
router.get('/posts', [PostsController, 'index'])

// Avoid: Eager loading
import PostsController from '#controllers/posts_controller'
router.get('/posts', [PostsController, 'index'])
```

### 5. Document Route Purposes
```typescript
// Authentication routes - allow guest users to log in/register
router
  .group(() => {
    router.get('/login', [AuthController, 'login']).as('login')
    router.post('/login', [AuthController, 'login'])
  })
  .use(middleware.guest())

// Protected dashboard routes - require authentication
router
  .group(() => {
    router.get('/dashboard', [DashboardController, 'index']).as('dashboard')
    router.get('/settings', [SettingsController, 'index']).as('settings')
  })
  .use(middleware.auth())

// API routes - require API authentication
router
  .group(() => {
    router.resource('users', ApiUsersController).apiOnly()
  })
  .prefix('/api/v1')
  .use(middleware.apiAuth())
```

## Troubleshooting

### Common Bootstrap Issues

1. **Environment Variable Errors**
   - Error: `Missing environment variable`
   - Solution: Add missing variables to `.env` file or make them optional

2. **Middleware Registration Order**
   - Error: Middleware not working as expected
   - Solution: Check middleware registration order in `kernel.ts`

3. **Route Not Found**
   - Error: 404 for defined routes
   - Solution: Verify route registration and middleware blocking access

4. **Circular Dependencies**
   - Error: Cannot resolve dependencies
   - Solution: Use lazy imports and avoid circular references

### Debugging Bootstrap Process
```typescript
// start/debug.ts (development only)
import app from '@adonisjs/core/services/app'

if (app.inDev) {
  console.log('Environment:', app.nodeEnv)
  console.log('App version:', app.version)
  console.log('Config loaded:', Object.keys(app.config))
  
  // Log route registration
  router.commit()
  console.log('Registered routes:', router.toJSON())
}
```

This bootstrap system provides a solid foundation for application initialization, configuration, and routing while maintaining flexibility and type safety.