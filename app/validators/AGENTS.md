# AGENTS.md - Validators Documentation

## Validators Overview

This directory contains form validation logic using VineJS, AdonisJS's official validation library. Validators ensure data integrity and provide user-friendly error messages for form submissions.

## Validation Principles

### Purpose
- Validate user input from forms and API requests
- Provide clear error messages for invalid data
- Transform and normalize input data
- Ensure data consistency before processing

### VineJS Philosophy
- Schema-first validation with TypeScript support
- Compile-time optimizations for better performance
- Extensible with custom rules and transformations
- Built-in internationalization support

## Basic Validator Structure

### Simple Validator
```typescript
import vine from '@vinejs/vine'

export const createUserValidator = vine.compile(
  vine.object({
    email: vine.string().email().normalizeEmail(),
    password: vine.string().minLength(8),
    name: vine.string().minLength(2).maxLength(100)
  })
)
```

### Validator with Optional Fields
```typescript
export const updateUserValidator = vine.compile(
  vine.object({
    email: vine.string().email().normalizeEmail().optional(),
    password: vine.string().minLength(8).optional(),
    name: vine.string().minLength(2).maxLength(100).optional(),
    age: vine.number().min(13).max(120).optional()
  })
)
```

### Conditional Validation
```typescript
export const orderValidator = vine.compile(
  vine.object({
    items: vine.array(vine.object({
      productId: vine.number(),
      quantity: vine.number().min(1)
    })),
    shippingMethod: vine.enum(['standard', 'express', 'overnight']),
    shippingAddress: vine.object({
      street: vine.string(),
      city: vine.string(),
      zipCode: vine.string().regex(/^\d{5}(-\d{4})?$/),
      country: vine.string()
    }).requiredWhen('shippingMethod', '!=', 'pickup')
  })
)
```

## Built-in Validation Rules

### String Validation
```typescript
vine.object({
  // Basic string validation
  name: vine.string(),
  
  // Length constraints
  username: vine.string().minLength(3).maxLength(20),
  
  // Pattern matching
  phone: vine.string().regex(/^\+?[\d\s-()]+$/),
  
  // Predefined formats
  email: vine.string().email(),
  url: vine.string().url(),
  
  // Normalization
  normalizedEmail: vine.string().email().normalizeEmail(),
  trimmedName: vine.string().trim(),
  
  // Case transformation
  upperCode: vine.string().toUpperCase(),
  lowerSlug: vine.string().toLowerCase(),
  
  // Enum validation
  status: vine.enum(['active', 'inactive', 'pending']),
  
  // Fixed values
  acceptTerms: vine.string().in(['yes', 'true', '1'])
})
```

### Number Validation
```typescript
vine.object({
  // Basic number validation
  age: vine.number(),
  
  // Integer validation
  count: vine.number().withoutDecimals(),
  
  // Range validation
  price: vine.number().min(0.01).max(99999.99),
  rating: vine.number().min(1).max(5),
  
  // Positive/negative
  balance: vine.number().positive(),
  debt: vine.number().negative(),
  
  // Decimal places
  currency: vine.number().decimal([0, 2])
})
```

### Boolean Validation
```typescript
vine.object({
  isActive: vine.boolean(),
  
  // Optional boolean with default
  emailNotifications: vine.boolean().optional(),
  
  // Accept various truthy values
  acceptTerms: vine.accepted() // accepts: true, 'true', '1', 1, 'yes', 'on'
})
```

### Date Validation
```typescript
vine.object({
  birthDate: vine.date(),
  
  // Date format
  eventDate: vine.date({ format: 'YYYY-MM-DD' }),
  
  // Date constraints
  scheduledAt: vine.date().afterField('createdAt'),
  endDate: vine.date().after('today'),
  appointmentDate: vine.date().before('2025-12-31'),
  
  // Date range
  validUntil: vine.date().range({
    start: new Date(),
    end: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year from now
  })
})
```

### Array Validation
```typescript
vine.object({
  // Array of primitives
  tags: vine.array(vine.string()),
  
  // Array constraints
  categories: vine.array(vine.number()).minLength(1).maxLength(5),
  
  // Array of objects
  items: vine.array(vine.object({
    name: vine.string(),
    price: vine.number().min(0)
  })),
  
  // Distinct values
  uniqueIds: vine.array(vine.number()).distinct()
})
```

### File Validation
```typescript
vine.object({
  // Basic file validation
  avatar: vine.file(),
  
  // File constraints
  resume: vine.file({
    size: '5mb',
    extnames: ['pdf', 'doc', 'docx']
  }),
  
  // Image validation
  profilePicture: vine.file({
    size: '2mb',
    extnames: ['jpg', 'jpeg', 'png', 'gif']
  }),
  
  // Multiple files
  documents: vine.array(vine.file({
    size: '10mb',
    extnames: ['pdf', 'doc', 'docx', 'txt']
  })).maxLength(10)
})
```

## Advanced Validation Patterns

### Password Confirmation
```typescript
export const changePasswordValidator = vine.compile(
  vine.object({
    currentPassword: vine.string(),
    password: vine.string().minLength(8),
    passwordConfirmation: vine.string().confirmed({ confirmationField: 'password' })
  })
)
```

### Conditional Fields
```typescript
export const paymentValidator = vine.compile(
  vine.object({
    paymentMethod: vine.enum(['credit_card', 'bank_transfer', 'paypal']),
    
    // Required only for credit card payments
    cardNumber: vine.string()
      .requiredWhen('paymentMethod', '=', 'credit_card')
      .regex(/^\d{16}$/),
    
    expiryDate: vine.string()
      .requiredWhen('paymentMethod', '=', 'credit_card')
      .regex(/^(0[1-9]|1[0-2])\/\d{2}$/),
    
    cvv: vine.string()
      .requiredWhen('paymentMethod', '=', 'credit_card')
      .regex(/^\d{3,4}$/),
    
    // Required only for bank transfer
    bankAccount: vine.string()
      .requiredWhen('paymentMethod', '=', 'bank_transfer'),
    
    // Required only for PayPal
    paypalEmail: vine.string()
      .email()
      .requiredWhen('paymentMethod', '=', 'paypal')
  })
)
```

### Cross-Field Validation
```typescript
export const eventValidator = vine.compile(
  vine.object({
    startDate: vine.date(),
    endDate: vine.date().afterField('startDate'),
    
    earlyBirdPrice: vine.number().min(0),
    regularPrice: vine.number().min(0).minField('earlyBirdPrice'),
    
    minParticipants: vine.number().min(1),
    maxParticipants: vine.number().min(1).minField('minParticipants')
  })
)
```

### Custom Validation Messages
```typescript
export const profileValidator = vine.compile(
  vine.object({
    username: vine.string()
      .minLength(3)
      .maxLength(20)
      .regex(/^[a-zA-Z0-9_]+$/)
  })
)

// Custom messages
profileValidator.messagesProvider = new SimpleMessagesProvider({
  'username.required': 'Username is required',
  'username.minLength': 'Username must be at least 3 characters',
  'username.maxLength': 'Username cannot exceed 20 characters',
  'username.regex': 'Username can only contain letters, numbers, and underscores'
})
```

## Custom Validation Rules

### Creating Custom Rules
```typescript
import vine from '@vinejs/vine'
import { FieldContext } from '@vinejs/vine/types'

// Custom rule to check if username is available
const uniqueUsername = vine.createRule(async (value: unknown, _options: undefined, field: FieldContext) => {
  if (typeof value !== 'string') {
    return
  }
  
  // Check database for existing username
  const existingUser = await User.findBy('username', value)
  
  if (existingUser) {
    field.report('Username is already taken', 'uniqueUsername', field)
  }
})

// Use custom rule
export const registerValidator = vine.compile(
  vine.object({
    username: vine.string().use(uniqueUsername()),
    email: vine.string().email(),
    password: vine.string().minLength(8)
  })
)
```

### Parameterized Custom Rules
```typescript
const minWords = vine.createRule((options: { minWords: number }) => {
  return (value: unknown, _: undefined, field: FieldContext) => {
    if (typeof value !== 'string') {
      return
    }
    
    const wordCount = value.trim().split(/\s+/).length
    
    if (wordCount < options.minWords) {
      field.report(
        `Field must contain at least ${options.minWords} words`,
        'minWords',
        field,
        options
      )
    }
  }
})

// Usage
export const postValidator = vine.compile(
  vine.object({
    title: vine.string().minLength(5),
    content: vine.string().use(minWords({ minWords: 10 }))
  })
)
```

### Async Custom Rules
```typescript
const uniqueEmail = vine.createRule(async (value: unknown, _options: undefined, field: FieldContext) => {
  if (typeof value !== 'string') {
    return
  }
  
  const existingUser = await Database
    .from('users')
    .where('email', value)
    .first()
  
  if (existingUser) {
    field.report('Email is already registered', 'uniqueEmail', field)
  }
})

// Usage with exclude current user for updates
const uniqueEmailExcept = vine.createRule((options: { exceptId?: number }) => {
  return async (value: unknown, _: undefined, field: FieldContext) => {
    if (typeof value !== 'string') {
      return
    }
    
    const query = Database.from('users').where('email', value)
    
    if (options.exceptId) {
      query.whereNot('id', options.exceptId)
    }
    
    const existingUser = await query.first()
    
    if (existingUser) {
      field.report('Email is already registered', 'uniqueEmail', field)
    }
  }
})
```

## Using Validators in Controllers

### Basic Usage
```typescript
import { registerUserValidator } from '#validators/register_user_validator'

export default class AuthController {
  async register({ request, response }: HttpContext) {
    // Validate request data
    const data = await request.validateUsing(registerUserValidator)
    
    // Data is now validated and type-safe
    const user = await User.create({
      email: data.email,
      password: data.password
    })
    
    return response.json({ user })
  }
}
```

### Handling Validation Errors
```typescript
export default class PostsController {
  async store({ request, response }: HttpContext) {
    try {
      const data = await request.validateUsing(createPostValidator)
      
      const post = await Post.create(data)
      return response.json({ post })
    } catch (error) {
      if (error.code === 'E_VALIDATION_ERROR') {
        return response.status(422).json({
          error: 'Validation failed',
          messages: error.messages
        })
      }
      
      throw error
    }
  }
}
```

### Manual Validation
```typescript
import vine from '@vinejs/vine'

export default class ApiController {
  async validateData({ request, response }: HttpContext) {
    const validator = vine.compile(
      vine.object({
        items: vine.array(vine.object({
          id: vine.number(),
          quantity: vine.number().min(1)
        }))
      })
    )
    
    try {
      const data = await validator.validate(request.body())
      return response.json({ valid: true, data })
    } catch (error) {
      return response.status(422).json({
        valid: false,
        errors: error.messages
      })
    }
  }
}
```

## API vs Form Validation

### Form Validation (HTML Forms)
```typescript
// Form validator expects traditional form fields
export const loginFormValidator = vine.compile(
  vine.object({
    email: vine.string().email().normalizeEmail(),
    password: vine.string().minLength(1),
    remember: vine.boolean().optional(),
    _token: vine.string() // CSRF token
  })
)
```

### API Validation (JSON)
```typescript
// API validator for JSON payloads
export const loginApiValidator = vine.compile(
  vine.object({
    email: vine.string().email().normalizeEmail(),
    password: vine.string().minLength(1),
    remember: vine.boolean().optional()
    // No CSRF token needed for API
  })
)
```

### Content-Type Specific Validation
```typescript
export default class FlexibleController {
  async store({ request, response }: HttpContext) {
    const contentType = request.header('content-type')
    
    let validator: CompiledSchema
    
    if (contentType?.includes('application/json')) {
      validator = apiValidator
    } else {
      validator = formValidator
    }
    
    const data = await request.validateUsing(validator)
    // Process data...
  }
}
```

## Error Handling and Messages

### Custom Error Messages
```typescript
import { SimpleMessagesProvider } from '@vinejs/vine'

export const userValidator = vine.compile(
  vine.object({
    email: vine.string().email(),
    age: vine.number().min(18)
  })
)

userValidator.messagesProvider = new SimpleMessagesProvider({
  'email.required': 'Please provide your email address',
  'email.email': 'Please enter a valid email address',
  'age.required': 'Age is required',
  'age.min': 'You must be at least 18 years old'
})
```

### Internationalization
```typescript
import { I18nMessagesProvider } from '@vinejs/vine'

// messages/en.json
{
  "validation": {
    "required": "The {{ field }} field is required",
    "email": "The {{ field }} field must be a valid email",
    "minLength": "The {{ field }} field must be at least {{ min }} characters"
  }
}

// In your validator file
userValidator.messagesProvider = new I18nMessagesProvider({
  'email.required': 'validation.required',
  'email.email': 'validation.email',
  'password.minLength': 'validation.minLength'
})
```

### Field-Specific Messages
```typescript
export const complexValidator = vine.compile(
  vine.object({
    username: vine.string().minLength(3).maxLength(20),
    email: vine.string().email(),
    password: vine.string().minLength(8)
  })
)

complexValidator.messagesProvider = new SimpleMessagesProvider({
  // Field-specific messages
  'username.required': 'Username is required for account creation',
  'username.minLength': 'Username must be at least 3 characters long',
  'username.maxLength': 'Username cannot exceed 20 characters',
  
  'email.required': 'Email address is required',
  'email.email': 'Please provide a valid email address',
  
  'password.required': 'Password is required',
  'password.minLength': 'Password must be at least 8 characters for security'
})
```

## Testing Validators

### Unit Testing Validators
```typescript
import { test } from '@japa/runner'
import { registerUserValidator } from '#validators/register_user_validator'

test.group('Register User Validator', () => {
  test('validates correct data', async ({ assert }) => {
    const validData = {
      email: 'user@example.com',
      password: 'password123',
      passwordConfirmation: 'password123'
    }
    
    const result = await registerUserValidator.validate(validData)
    
    assert.equal(result.email, 'user@example.com')
    assert.equal(result.password, 'password123')
  })
  
  test('rejects invalid email', async ({ assert }) => {
    const invalidData = {
      email: 'invalid-email',
      password: 'password123',
      passwordConfirmation: 'password123'
    }
    
    await assert.rejects(
      () => registerUserValidator.validate(invalidData),
      'The email field must be a valid email address'
    )
  })
  
  test('rejects password mismatch', async ({ assert }) => {
    const invalidData = {
      email: 'user@example.com',
      password: 'password123',
      passwordConfirmation: 'different-password'
    }
    
    await assert.rejects(
      () => registerUserValidator.validate(invalidData),
      'The passwordConfirmation field and password field must be the same'
    )
  })
})
```

### Testing Custom Rules
```typescript
test.group('Custom Rules', () => {
  test('uniqueEmail rejects duplicate email', async ({ assert }) => {
    // Create user in database
    await UserFactory.merge({ email: 'existing@example.com' }).create()
    
    const validator = vine.compile(
      vine.object({
        email: vine.string().email().use(uniqueEmail())
      })
    )
    
    await assert.rejects(
      () => validator.validate({ email: 'existing@example.com' }),
      'Email is already registered'
    )
  })
  
  test('uniqueEmail allows new email', async ({ assert }) => {
    const validator = vine.compile(
      vine.object({
        email: vine.string().email().use(uniqueEmail())
      })
    )
    
    const result = await validator.validate({ email: 'new@example.com' })
    assert.equal(result.email, 'new@example.com')
  })
})
```

### Functional Testing with Controllers
```typescript
test.group('Registration Endpoint', () => {
  test('creates user with valid data', async ({ client, assert }) => {
    const userData = {
      email: 'newuser@example.com',
      password: 'password123',
      passwordConfirmation: 'password123'
    }
    
    const response = await client
      .post('/register')
      .json(userData)
    
    response.assertStatus(201)
    
    const user = await User.findByOrFail('email', userData.email)
    assert.exists(user)
  })
  
  test('returns validation errors for invalid data', async ({ client }) => {
    const invalidData = {
      email: 'invalid-email',
      password: '123', // Too short
      passwordConfirmation: 'different'
    }
    
    const response = await client
      .post('/register')
      .json(invalidData)
    
    response.assertStatus(422)
    response.assertBodyContains({
      errors: {
        email: ['The email field must be a valid email address'],
        password: ['The password field must be at least 6 characters'],
        passwordConfirmation: ['The passwordConfirmation field and password field must be the same']
      }
    })
  })
})
```

## Performance Optimization

### Validator Compilation
```typescript
// Compile validators once at module level
export const userValidator = vine.compile(
  vine.object({
    email: vine.string().email(),
    name: vine.string().minLength(2)
  })
)

// Avoid recompiling in functions
export default class UsersController {
  async store({ request }: HttpContext) {
    // Good: Use pre-compiled validator
    const data = await request.validateUsing(userValidator)
    
    // Avoid: Compiling in every request
    // const validator = vine.compile(vine.object({ ... }))
    // const data = await request.validateUsing(validator)
  }
}
```

### Conditional Validation Loading
```typescript
// Load complex validators only when needed
export default class OrdersController {
  async store({ request }: HttpContext) {
    const orderType = request.input('type')
    
    let validator: CompiledSchema
    
    switch (orderType) {
      case 'subscription':
        const { subscriptionOrderValidator } = await import('#validators/subscription_order_validator')
        validator = subscriptionOrderValidator
        break
      case 'one-time':
        const { oneTimeOrderValidator } = await import('#validators/one_time_order_validator')
        validator = oneTimeOrderValidator
        break
      default:
        const { basicOrderValidator } = await import('#validators/basic_order_validator')
        validator = basicOrderValidator
    }
    
    const data = await request.validateUsing(validator)
    // Process order...
  }
}
```

## Best Practices

### 1. Organize Validators by Domain
```
app/validators/
├── auth/
│   ├── login_validator.ts
│   ├── register_validator.ts
│   └── password_reset_validator.ts
├── users/
│   ├── create_user_validator.ts
│   └── update_user_validator.ts
├── posts/
│   ├── create_post_validator.ts
│   └── update_post_validator.ts
└── shared/
    ├── pagination_validator.ts
    └── search_validator.ts
```

### 2. Use Descriptive Validator Names
```typescript
// Good: Descriptive names
export const registerUserValidator = vine.compile(...)
export const updateProfileValidator = vine.compile(...)
export const createBlogPostValidator = vine.compile(...)

// Avoid: Generic names
export const validator = vine.compile(...)
export const userSchema = vine.compile(...)
```

### 3. Extract Common Validation Logic
```typescript
// shared/base_validators.ts
export const emailField = vine.string().email().normalizeEmail()
export const passwordField = vine.string().minLength(8)
export const nameField = vine.string().minLength(2).maxLength(100)

// Usage in specific validators
export const registerValidator = vine.compile(
  vine.object({
    email: emailField,
    password: passwordField,
    name: nameField
  })
)
```

### 4. Provide Clear Error Messages
```typescript
// Good: Clear, actionable messages
userValidator.messagesProvider = new SimpleMessagesProvider({
  'email.required': 'Email address is required to create your account',
  'email.email': 'Please enter a valid email address (e.g., user@example.com)',
  'password.minLength': 'Password must be at least 8 characters for security'
})

// Avoid: Vague messages
userValidator.messagesProvider = new SimpleMessagesProvider({
  'email.required': 'Field required',
  'email.email': 'Invalid format',
  'password.minLength': 'Too short'
})
```

### 5. Use TypeScript for Better DX
```typescript
// Define interfaces for validated data
interface CreateUserData {
  email: string
  password: string
  name: string
}

export const createUserValidator = vine.compile(
  vine.object({
    email: vine.string().email().normalizeEmail(),
    password: vine.string().minLength(8),
    name: vine.string().minLength(2).maxLength(100)
  })
)

// TypeScript will infer the correct type
// const data: CreateUserData = await request.validateUsing(createUserValidator)
```

### 6. Handle File Validation Properly
```typescript
export const uploadValidator = vine.compile(
  vine.object({
    avatar: vine.file({
      size: '2mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp']
    }).optional(),
    
    documents: vine.array(
      vine.file({
        size: '5mb',
        extnames: ['pdf', 'doc', 'docx']
      })
    ).minLength(1).maxLength(5)
  })
)
```

## Creating New Validators

### Command Line Generation
```bash
# Create basic validator
node ace make:validator CreateUserValidator

# Create in subdirectory  
node ace make:validator auth/LoginValidator
```

### Template for New Validators
```typescript
import vine from '@vinejs/vine'

export const exampleValidator = vine.compile(
  vine.object({
    // Define your validation schema here
  })
)

// Optional: Custom error messages
exampleValidator.messagesProvider = new SimpleMessagesProvider({
  // Define custom messages
})
```

## Troubleshooting

### Common Issues

1. **Type errors**: Ensure proper imports and TypeScript configuration
2. **Async rules not working**: Make sure to await custom async rules
3. **File validation fails**: Check file upload configuration in bodyparser
4. **Custom messages not showing**: Verify message provider is set correctly
5. **Performance issues**: Avoid recompiling validators in request handlers

### Debugging Validation
```typescript
export const debugValidator = vine.compile(
  vine.object({
    email: vine.string().email()
  })
)

// Add debug logging
debugValidator.messagesProvider = new class extends SimpleMessagesProvider {
  getMessage(rule: string, field: string, args?: any) {
    console.log(`Validation failed: ${rule} for field: ${field}`, args)
    return super.getMessage(rule, field, args)
  }
}({
  'email.required': 'Email is required',
  'email.email': 'Email must be valid'
})
```