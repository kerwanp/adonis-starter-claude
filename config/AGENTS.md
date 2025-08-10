# AGENTS.md - Configuration Documentation

## Configuration Overview

This directory contains all configuration files for the AdonisJS application. Configuration files define how different services and components behave, using environment variables for environment-specific settings.

## Configuration Principles

### Purpose
- Centralize application settings and service configurations
- Provide environment-specific configuration through environment variables
- Ensure type safety for configuration values
- Separate configuration from code for better maintainability

### Environment-Driven Configuration
- Use environment variables for values that change between environments
- Validate environment variables at application startup
- Provide sensible defaults where appropriate
- Keep secrets and sensitive data in environment variables only

## Configuration Structure

### Basic Configuration Pattern
```typescript
import env from '#start/env'
import { defineConfig } from '@adonisjs/package'

export default defineConfig({
  // Configuration options
  option1: env.get('ENV_VAR_1'),
  option2: env.get('ENV_VAR_2', 'default_value'),
  
  // Nested configuration
  nested: {
    enabled: env.get('FEATURE_ENABLED', false),
    timeout: env.get('TIMEOUT_MS', 5000)
  }
})
```

### Environment Variable Validation
Environment variables are validated in `start/env.ts`:

```typescript
import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  HOST: Env.schema.string({ format: 'host' }),
  
  // Custom validation
  CUSTOM_URL: Env.schema.string({ format: 'url' }),
  MAX_CONNECTIONS: Env.schema.number.optional(),
  FEATURE_ENABLED: Env.schema.boolean.optional()
})
```

## Core Configuration Files

### Application Configuration (`app.ts`)
Core HTTP and application settings:

```typescript
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { Secret } from '@adonisjs/core/helpers'
import { defineConfig } from '@adonisjs/core/http'

// App key for encryption
export const appKey = new Secret(env.get('APP_KEY'))

// HTTP server configuration
export const http = defineConfig({
  generateRequestId: true,
  allowMethodSpoofing: false,
  useAsyncLocalStorage: false,
  
  cookie: {
    domain: '',
    path: '/',
    maxAge: '2h',
    httpOnly: true,
    secure: app.inProduction,
    sameSite: 'lax',
  },
})
```

Key settings:
- **appKey**: Used for encryption, signing, and security operations
- **generateRequestId**: Adds unique request IDs for tracing
- **allowMethodSpoofing**: Allows HTML forms to use PUT/DELETE methods
- **cookie**: Default cookie settings for the application

### Database Configuration (`database.ts`)
Database connections and settings:

```typescript
import env from '#start/env'
import { defineConfig } from '@adonisjs/lucid'

const dbConfig = defineConfig({
  connection: 'postgres',
  connections: {
    postgres: {
      client: 'pg',
      connection: {
        host: env.get('DB_HOST'),
        port: env.get('DB_PORT'),
        user: env.get('DB_USER'),
        password: env.get('DB_PASSWORD'),
        database: env.get('DB_DATABASE'),
      },
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
      debug: !app.inProduction,
    },
    
    // Additional connections
    mysql: {
      client: 'mysql2',
      connection: {
        host: env.get('MYSQL_HOST'),
        port: env.get('MYSQL_PORT'),
        user: env.get('MYSQL_USER'),
        password: env.get('MYSQL_PASSWORD'),
        database: env.get('MYSQL_DATABASE'),
      }
    }
  },
})

export default dbConfig
```

### Authentication Configuration (`auth.ts`)
Authentication guards and providers:

```typescript
import { defineConfig } from '@adonisjs/auth'
import { sessionGuard, sessionUserProvider } from '@adonisjs/auth/session'
import { jwtGuard, jwtUserProvider } from '@adonisjs/auth/jwt'

const authConfig = defineConfig({
  default: 'web',
  guards: {
    // Session-based authentication
    web: sessionGuard({
      useRememberMeTokens: false,
      provider: sessionUserProvider({
        model: () => import('#models/user'),
      }),
    }),
    
    // JWT authentication for API
    api: jwtGuard({
      provider: jwtUserProvider({
        model: () => import('#models/user'),
      }),
      secret: env.get('JWT_SECRET'),
      expiresIn: '7 days'
    }),
  },
})

export default authConfig

// Type declarations for TypeScript
declare module '@adonisjs/auth/types' {
  export interface Authenticators extends InferAuthenticators<typeof authConfig> {}
}
```

### Session Configuration (`session.ts`)
Session storage and management:

```typescript
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig, stores } from '@adonisjs/session'

export default defineConfig({
  enabled: true,
  cookieName: 'adonis-session',
  clearWithBrowser: false,
  age: '2h',
  regenerate: false,
  
  store: env.get('SESSION_DRIVER') === 'redis' ? 'redis' : 'cookie',
  stores: {
    cookie: stores.cookie({
      httpOnly: true,
      secure: app.inProduction,
      sameSite: 'lax',
    }),
    
    redis: stores.redis({
      host: env.get('REDIS_HOST'),
      port: env.get('REDIS_PORT'),
      password: env.get('REDIS_PASSWORD'),
      db: 0,
      keyPrefix: 'sess:',
    }),
    
    file: stores.file({
      location: app.makePath('tmp/sessions')
    })
  },
})
```

## Advanced Configuration Patterns

### Environment-Specific Configuration
```typescript
import env from '#start/env'
import app from '@adonisjs/core/services/app'

export default defineConfig({
  // Development settings
  debug: app.inDev,
  
  // Production optimizations
  cache: {
    enabled: app.inProduction,
    ttl: app.inProduction ? 3600 : 60,
    driver: app.inProduction ? 'redis' : 'memory'
  },
  
  // Test environment overrides
  rateLimiting: {
    enabled: !app.inTest,
    maxAttempts: app.inTest ? 1000 : 60
  }
})
```

### Configuration with Validation
```typescript
import env from '#start/env'
import { defineConfig } from '@adonisjs/core'

export default defineConfig({
  email: {
    driver: env.get('MAIL_DRIVER', 'smtp'),
    
    drivers: {
      smtp: {
        host: env.get('SMTP_HOST'),
        port: env.get('SMTP_PORT'),
        auth: {
          user: env.get('SMTP_USER'),
          pass: env.get('SMTP_PASS'),
        },
        secure: env.get('SMTP_SECURE', false),
      },
      
      ses: {
        accessKeyId: env.get('AWS_ACCESS_KEY_ID'),
        secretAccessKey: env.get('AWS_SECRET_ACCESS_KEY'),
        region: env.get('AWS_REGION', 'us-east-1'),
      }
    }
  },
  
  // Validate configuration at startup
  validate() {
    const driver = this.email.driver
    const config = this.email.drivers[driver]
    
    if (!config) {
      throw new Error(`Invalid email driver: ${driver}`)
    }
    
    if (driver === 'smtp' && !config.host) {
      throw new Error('SMTP_HOST is required when using SMTP driver')
    }
  }
})
```

### Conditional Configuration Loading
```typescript
import env from '#start/env'
import app from '@adonisjs/core/services/app'

// Base configuration
const baseConfig = {
  enabled: true,
  timeout: 30000
}

// Environment-specific overrides
const environmentConfig = {
  development: {
    debug: true,
    timeout: 60000
  },
  production: {
    debug: false,
    compression: true,
    cacheHeaders: true
  },
  test: {
    timeout: 5000,
    mockExternalCalls: true
  }
}

export default defineConfig({
  ...baseConfig,
  ...environmentConfig[app.nodeEnv] || {}
})
```

## Configuration Files Reference

### Core Files

#### `app.ts` - Application Settings
- HTTP server configuration
- Cookie settings
- Request handling options
- Security settings

#### `database.ts` - Database Configuration  
- Database connections
- Migration settings
- Query debugging
- Connection pooling

#### `auth.ts` - Authentication Configuration
- Authentication guards (session, JWT, etc.)
- User providers
- Guard-specific settings
- Type declarations

#### `session.ts` - Session Management
- Session storage drivers
- Session cookie settings
- Session lifetime
- Cross-domain settings

#### `hash.ts` - Password Hashing
```typescript
import { defineConfig, drivers } from '@adonisjs/core/hash'

export default defineConfig({
  default: 'bcrypt',
  
  list: {
    bcrypt: drivers.bcrypt({
      rounds: 12,
    }),
    
    argon2: drivers.argon2({
      variant: 'id',
      memory: 65536,
      time: 3,
      parallelism: 4,
    }),
  },
})
```

#### `cors.ts` - Cross-Origin Resource Sharing
```typescript
import { defineConfig } from '@adonisjs/cors'

export default defineConfig({
  enabled: true,
  origin: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE'],
  headers: true,
  exposeHeaders: [
    'cache-control',
    'content-language',
    'content-type',
    'expires',
    'last-modified',
    'pragma',
  ],
  credentials: true,
  maxAge: 90,
})
```

#### `bodyparser.ts` - Request Body Parsing
```typescript
import { defineConfig } from '@adonisjs/core/bodyparser'
import app from '@adonisjs/core/services/app'

export default defineConfig({
  whitelist: [
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
  ],
  
  json: {
    encoding: 'utf8',
    limit: '1mb',
    strict: true,
    types: ['application/json'],
  },
  
  form: {
    encoding: 'utf8',
    limit: '1mb',
    queryString: {},
    types: ['application/x-www-form-urlencoded'],
  },
  
  raw: {
    encoding: 'utf8',
    limit: '1mb',
    types: ['text/*'],
  },
  
  multipart: {
    autoProcess: true,
    processManually: [],
    encoding: 'utf8',
    maxFields: 1000,
    limit: '20mb',
    types: ['multipart/form-data'],
    
    // File upload settings
    tmpFileName() {
      return `tmp_${new Date().getTime()}.tmp`
    },
  },
})
```

### Service-Specific Configuration

#### `logger.ts` - Logging Configuration
```typescript
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig, targets } from '@adonisjs/core/logger'

export default defineConfig({
  default: 'app',
  
  loggers: {
    app: {
      enabled: true,
      name: env.get('APP_NAME'),
      level: env.get('LOG_LEVEL'),
      transport: {
        targets: [
          targets.pretty({
            levelFirst: false,
          }),
          
          // Production logging to file
          ...(app.inProduction ? [
            targets.file({
              destination: app.makePath('logs/app.log'),
              sync: false,
            }),
          ] : []),
        ],
      },
    },
  },
})
```

#### `shield.ts` - Security Headers
```typescript
import { defineConfig } from '@adonisjs/shield'

export default defineConfig({
  csp: {
    enabled: true,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      fontSrc: ["'self'"],
    },
    reportOnly: false,
  },
  
  csrf: {
    enabled: true,
    exceptRoutes: ['/api/*'],
    enableXsrfCookie: true,
    methods: ['POST', 'PUT', 'PATCH', 'DELETE'],
  },
  
  hsts: {
    enabled: true,
    maxAge: '180 days',
  },
  
  contentTypeSniffing: {
    enabled: true,
  },
})
```

#### `static.ts` - Static File Serving
```typescript
import { defineConfig } from '@adonisjs/static'

export default defineConfig({
  enabled: true,
  etag: true,
  lastModified: true,
  dotFiles: 'ignore',
  
  // Cache headers for production
  headers: app.inProduction ? {
    'Cache-Control': 'public, max-age=31536000',
  } : {},
})
```

## Environment Variables Management

### Environment Schema Definition
```typescript
// start/env.ts
import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  // Application
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  APP_NAME: Env.schema.string.optional(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']),
  
  // Database
  DB_CONNECTION: Env.schema.enum(['postgres', 'mysql', 'sqlite'] as const),
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),
  
  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'file', 'redis'] as const),
  
  // Redis (optional)
  REDIS_HOST: Env.schema.string.optional({ format: 'host' }),
  REDIS_PORT: Env.schema.number.optional(),
  REDIS_PASSWORD: Env.schema.string.optional(),
  
  // Email (optional)
  MAIL_DRIVER: Env.schema.enum(['smtp', 'ses', 'mailgun'] as const).optional(),
  SMTP_HOST: Env.schema.string.optional({ format: 'host' }),
  SMTP_PORT: Env.schema.number.optional(),
  SMTP_USER: Env.schema.string.optional(),
  SMTP_PASS: Env.schema.string.optional(),
  
  // External Services
  AWS_ACCESS_KEY_ID: Env.schema.string.optional(),
  AWS_SECRET_ACCESS_KEY: Env.schema.string.optional(),
  AWS_REGION: Env.schema.string.optional(),
  
  // Feature Flags
  FEATURE_ANALYTICS: Env.schema.boolean.optional(),
  FEATURE_PAYMENTS: Env.schema.boolean.optional(),
})
```

### Environment File Examples

#### `.env` (Development)
```bash
NODE_ENV=development
PORT=3333
APP_KEY=your-secure-app-key-here
HOST=localhost
LOG_LEVEL=debug

DB_CONNECTION=postgres
DB_HOST=localhost
DB_PORT=5432
DB_USER=adonis
DB_PASSWORD=adonis
DB_DATABASE=adonis_dev

SESSION_DRIVER=cookie

# Optional services
REDIS_HOST=localhost
REDIS_PORT=6379

MAIL_DRIVER=smtp
SMTP_HOST=localhost
SMTP_PORT=1025

# Feature flags
FEATURE_ANALYTICS=false
FEATURE_PAYMENTS=true
```

#### `.env.production` (Production)
```bash
NODE_ENV=production
PORT=3333
APP_KEY=your-production-app-key
HOST=0.0.0.0
LOG_LEVEL=warn

DB_CONNECTION=postgres
DB_HOST=prod-db-host
DB_PORT=5432
DB_USER=prod_user
DB_PASSWORD=secure-password
DB_DATABASE=adonis_prod

SESSION_DRIVER=redis
REDIS_HOST=redis-host
REDIS_PORT=6379
REDIS_PASSWORD=redis-password

MAIL_DRIVER=ses
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_REGION=us-east-1

FEATURE_ANALYTICS=true
FEATURE_PAYMENTS=true
```

#### `.env.test` (Testing)
```bash
NODE_ENV=test
PORT=3333
APP_KEY=test-app-key
HOST=localhost
LOG_LEVEL=error

DB_CONNECTION=postgres
DB_HOST=localhost
DB_PORT=5432
DB_USER=adonis
DB_PASSWORD=adonis
DB_DATABASE=adonis_test

SESSION_DRIVER=cookie

# Disable external services in tests
MAIL_DRIVER=smtp
SMTP_HOST=localhost
SMTP_PORT=1025

FEATURE_ANALYTICS=false
FEATURE_PAYMENTS=false
```

## Configuration Best Practices

### 1. Use Environment Variables for Secrets
```typescript
// Good: Environment variables
const config = {
  apiKey: env.get('API_KEY'),
  dbPassword: env.get('DB_PASSWORD')
}

// Avoid: Hardcoded secrets
const config = {
  apiKey: 'secret-key-123',
  dbPassword: 'hardcoded-password'
}
```

### 2. Provide Sensible Defaults
```typescript
export default defineConfig({
  timeout: env.get('REQUEST_TIMEOUT', 30000), // 30 second default
  retries: env.get('MAX_RETRIES', 3),
  enabled: env.get('FEATURE_ENABLED', false),
  
  // Complex defaults
  cache: {
    driver: env.get('CACHE_DRIVER', app.inProduction ? 'redis' : 'memory'),
    ttl: env.get('CACHE_TTL', app.inProduction ? 3600 : 60)
  }
})
```

### 3. Validate Configuration Early
```typescript
// Validate required environment variables
const requiredEnvVars = ['DATABASE_URL', 'APP_KEY', 'REDIS_URL']
for (const envVar of requiredEnvVars) {
  if (!env.get(envVar)) {
    throw new Error(`Missing required environment variable: ${envVar}`)
  }
}

// Validate configuration relationships
if (env.get('SESSION_DRIVER') === 'redis' && !env.get('REDIS_HOST')) {
  throw new Error('REDIS_HOST is required when SESSION_DRIVER is redis')
}
```

### 4. Use TypeScript for Type Safety
```typescript
interface DatabaseConfig {
  connection: 'postgres' | 'mysql' | 'sqlite'
  host: string
  port: number
  user: string
  password?: string
  database: string
}

export const databaseConfig: DatabaseConfig = {
  connection: env.get('DB_CONNECTION'),
  host: env.get('DB_HOST'),
  port: env.get('DB_PORT'),
  user: env.get('DB_USER'),
  password: env.get('DB_PASSWORD'),
  database: env.get('DB_DATABASE')
}
```

### 5. Document Configuration Options
```typescript
/**
 * Email service configuration
 * 
 * @property driver - Email driver to use (smtp, ses, mailgun)
 * @property from - Default from address for emails
 * @property replyTo - Default reply-to address
 * @property drivers - Driver-specific configuration
 */
export default defineConfig({
  driver: env.get('MAIL_DRIVER', 'smtp'),
  from: env.get('MAIL_FROM', 'noreply@example.com'),
  replyTo: env.get('MAIL_REPLY_TO'),
  
  drivers: {
    smtp: {
      host: env.get('SMTP_HOST'),
      port: env.get('SMTP_PORT', 587),
      secure: env.get('SMTP_SECURE', false),
      auth: {
        user: env.get('SMTP_USER'),
        pass: env.get('SMTP_PASS')
      }
    }
  }
})
```

## Testing Configuration

### Configuration Testing
```typescript
import { test } from '@japa/runner'
import { Env } from '@adonisjs/core/env'

test.group('Configuration', () => {
  test('validates required environment variables', async ({ assert }) => {
    const createEnv = () => Env.create(new URL('./', import.meta.url), {
      REQUIRED_VAR: Env.schema.string()
    }, {
      REQUIRED_VAR: undefined
    })
    
    await assert.rejects(createEnv, 'Missing environment variable REQUIRED_VAR')
  })
  
  test('provides default values', async ({ assert }) => {
    const env = await Env.create(new URL('./', import.meta.url), {
      OPTIONAL_VAR: Env.schema.string.optional()
    }, {})
    
    assert.isUndefined(env.get('OPTIONAL_VAR'))
  })
  
  test('validates environment variable formats', async ({ assert }) => {
    await assert.rejects(
      () => Env.create(new URL('./', import.meta.url), {
        INVALID_URL: Env.schema.string({ format: 'url' })
      }, {
        INVALID_URL: 'not-a-url'
      }),
      'Invalid URL format'
    )
  })
})
```

### Configuration with Test Overrides
```typescript
// config/database.ts
export default defineConfig({
  connection: app.inTest ? 'sqlite' : env.get('DB_CONNECTION'),
  
  connections: {
    sqlite: {
      client: 'sqlite3',
      connection: {
        filename: app.inTest ? ':memory:' : app.makePath('database/test.sqlite3')
      },
      useNullAsDefault: true
    },
    
    postgres: {
      client: 'pg',
      connection: {
        host: env.get('DB_HOST'),
        port: env.get('DB_PORT'),
        database: app.inTest ? 'test_db' : env.get('DB_DATABASE')
      }
    }
  }
})
```

## Security Considerations

### 1. Never Commit Secrets
```bash
# .gitignore
.env
.env.local
.env.production
*.key
*.pem
```

### 2. Use Strong App Keys
```bash
# Generate secure app key
node ace generate:key

# Or manually with Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 3. Environment-Specific Security
```typescript
export default defineConfig({
  cookie: {
    httpOnly: true,
    secure: app.inProduction, // HTTPS only in production
    sameSite: 'strict',       // Prevent CSRF
  },
  
  cors: {
    origin: app.inProduction 
      ? ['https://yourdomain.com'] 
      : ['http://localhost:3000', 'http://localhost:3333'],
    credentials: true
  }
})
```

### 4. Validate External URLs
```typescript
const allowedHosts = ['api.service.com', 'cdn.service.com']

export default defineConfig({
  externalServices: {
    apiUrl: env.get('EXTERNAL_API_URL'),
    
    // Validate URL is from allowed host
    validateUrl(url: string) {
      const parsed = new URL(url)
      if (!allowedHosts.includes(parsed.hostname)) {
        throw new Error(`Disallowed host: ${parsed.hostname}`)
      }
    }
  }
})
```

## Creating New Configuration Files

### Configuration File Template
```typescript
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig } from '@adonisjs/package'

/**
 * Configuration for [service/feature name]
 */
export default defineConfig({
  // Basic settings
  enabled: env.get('FEATURE_ENABLED', true),
  
  // Environment-specific settings
  debug: app.inDev,
  
  // Service configuration
  settings: {
    timeout: env.get('SERVICE_TIMEOUT', 30000),
    retries: env.get('SERVICE_RETRIES', 3),
    baseUrl: env.get('SERVICE_BASE_URL')
  },
  
  // Validation method (optional)
  validate() {
    if (this.enabled && !this.settings.baseUrl) {
      throw new Error('SERVICE_BASE_URL is required when service is enabled')
    }
  }
})
```

### Adding Environment Variables
1. Add schema to `start/env.ts`:
```typescript
export default await Env.create(new URL('../', import.meta.url), {
  // ... existing variables
  NEW_SERVICE_URL: Env.schema.string.optional({ format: 'url' }),
  NEW_SERVICE_KEY: Env.schema.string.optional(),
})
```

2. Add to `.env` files:
```bash
NEW_SERVICE_URL=https://api.service.com
NEW_SERVICE_KEY=your-service-key
```

3. Use in configuration:
```typescript
export default defineConfig({
  service: {
    url: env.get('NEW_SERVICE_URL'),
    key: env.get('NEW_SERVICE_KEY')
  }
})
```

## Troubleshooting

### Common Configuration Issues

1. **Missing Environment Variables**
   - Error: Environment variable validation fails
   - Solution: Add missing variables to `.env` file or make them optional

2. **Invalid Environment Variable Format**
   - Error: Validation fails for URL/email/number formats
   - Solution: Check format in `.env` file matches schema requirements

3. **Configuration Not Loading**
   - Error: Configuration values are undefined
   - Solution: Verify import paths and file exports

4. **Type Errors**
   - Error: TypeScript errors in configuration files
   - Solution: Check imports and use proper types from packages

### Debugging Configuration
```typescript
// Add debug logging to configuration
export default defineConfig({
  debug: true,
  
  // Log configuration values (be careful with secrets!)
  logConfig() {
    if (this.debug) {
      console.log('Configuration loaded:', {
        environment: app.nodeEnv,
        database: {
          connection: env.get('DB_CONNECTION'),
          host: env.get('DB_HOST'),
          // Don't log passwords!
        }
      })
    }
  }
})
```

This configuration system provides a robust foundation for managing application settings across different environments while maintaining security and type safety.