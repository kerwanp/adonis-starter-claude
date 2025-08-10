# AGENTS.md - Model Factories Documentation

## Factories Overview

This directory contains model factories for testing and seeding the database. Factories provide a convenient way to generate test data with realistic values using the Faker library.

## Factory Principles

### Purpose
- Generate test data for unit and integration tests
- Seed development/staging databases with sample data
- Create consistent, reproducible test scenarios
- Reduce boilerplate in test files

### Naming Convention
- Factory files should be named in snake_case with `_factory` suffix
- Factory classes should be named in PascalCase with `Factory` suffix
- Examples: `user_factory.ts` → `UserFactory`, `order_item_factory.ts` → `OrderItemFactory`

## Basic Factory Structure

### Simple Factory
```typescript
import factory from '@adonisjs/lucid/factories'
import User from '#models/user'

export const UserFactory = factory
  .define(User, async ({ faker }) => {
    return {
      email: faker.internet.email(),
      username: faker.internet.username(),
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      password: 'password123',
      isActive: true
    }
  })
  .build()
```

### Factory with States
```typescript
import factory from '@adonisjs/lucid/factories'
import User from '#models/user'
import hash from '@adonisjs/core/services/hash'

export const UserFactory = factory
  .define(User, async ({ faker }) => {
    return {
      email: faker.internet.email(),
      username: faker.internet.username(),
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      password: await hash.make('password123'),
      isActive: true,
      emailVerified: true
    }
  })
  .state('unverified', (user) => {
    user.emailVerified = false
    user.emailVerificationToken = 'token123'
  })
  .state('inactive', (user) => {
    user.isActive = false
  })
  .state('admin', (user) => {
    user.role = 'admin'
    user.permissions = ['all']
  })
  .build()
```

## Factory Relationships

### Has Many Relationship
```typescript
export const UserFactory = factory
  .define(User, async ({ faker }) => {
    return {
      email: faker.internet.email(),
      name: faker.person.fullName()
    }
  })
  .relation('posts', () => PostFactory)
  .relation('comments', () => CommentFactory)
  .build()

export const PostFactory = factory
  .define(Post, async ({ faker }) => {
    return {
      title: faker.lorem.sentence(),
      content: faker.lorem.paragraphs(3),
      published: true
    }
  })
  .relation('comments', () => CommentFactory)
  .build()
```

### Belongs To Relationship
```typescript
export const PostFactory = factory
  .define(Post, async ({ faker }) => {
    return {
      title: faker.lorem.sentence(),
      content: faker.lorem.paragraphs(3),
      published: true
    }
  })
  .relation('author', () => UserFactory)
  .relation('category', () => CategoryFactory)
  .build()
```

### Many To Many Relationship
```typescript
export const UserFactory = factory
  .define(User, async ({ faker }) => {
    return {
      email: faker.internet.email(),
      name: faker.person.fullName()
    }
  })
  .relation('roles', () => RoleFactory)
  .build()

export const RoleFactory = factory
  .define(Role, async ({ faker }) => {
    return {
      name: faker.helpers.arrayElement(['admin', 'editor', 'viewer']),
      description: faker.lorem.sentence()
    }
  })
  .build()
```

## Factory Callbacks

### After Create Callback
```typescript
export const UserFactory = factory
  .define(User, async ({ faker }) => {
    return {
      email: faker.internet.email(),
      name: faker.person.fullName()
    }
  })
  .after('create', async (factory, model) => {
    // Create related profile after user is created
    await ProfileFactory.merge({ userId: model.id }).create()
    
    // Send welcome email
    await EmailService.sendWelcome(model)
  })
  .build()
```

### Before Create Callback
```typescript
export const OrderFactory = factory
  .define(Order, async ({ faker }) => {
    return {
      orderNumber: faker.string.alphanumeric(10),
      status: 'pending',
      total: 0
    }
  })
  .before('create', async (factory, attrs) => {
    // Calculate total before creating
    if (attrs.items) {
      attrs.total = attrs.items.reduce((sum, item) => {
        return sum + (item.price * item.quantity)
      }, 0)
    }
  })
  .build()
```

## Advanced Factory Patterns

### Dynamic Attributes
```typescript
export const ProductFactory = factory
  .define(Product, async ({ faker }) => {
    const basePrice = faker.number.float({ min: 10, max: 1000, fractionDigits: 2 })
    const discount = faker.number.int({ min: 0, max: 50 })
    
    return {
      name: faker.commerce.productName(),
      description: faker.commerce.productDescription(),
      sku: faker.string.alphanumeric(8).toUpperCase(),
      basePrice,
      discount,
      finalPrice: basePrice * (1 - discount / 100),
      stock: faker.number.int({ min: 0, max: 100 }),
      category: faker.commerce.department()
    }
  })
  .build()
```

### Sequence Numbers
```typescript
let emailSequence = 0
let orderSequence = 1000

export const UserFactory = factory
  .define(User, async ({ faker }) => {
    emailSequence++
    return {
      email: `user${emailSequence}@example.com`,
      username: `user${emailSequence}`,
      name: faker.person.fullName()
    }
  })
  .build()

export const OrderFactory = factory
  .define(Order, async ({ faker }) => {
    orderSequence++
    return {
      orderNumber: `ORD-${orderSequence}`,
      status: 'pending'
    }
  })
  .build()
```

### Conditional Logic
```typescript
export const UserFactory = factory
  .define(User, async ({ faker }) => {
    const age = faker.number.int({ min: 13, max: 80 })
    const isMinor = age < 18
    
    return {
      email: faker.internet.email(),
      age,
      parentalConsent: isMinor ? true : null,
      restrictions: isMinor ? ['age-restricted-content'] : [],
      verified: !isMinor
    }
  })
  .build()
```

## Using Factories in Tests

### Basic Usage
```typescript
import { test } from '@japa/runner'
import { UserFactory } from '#database/factories/user_factory'

test('creates a user', async ({ assert }) => {
  const user = await UserFactory.create()
  
  assert.exists(user.id)
  assert.exists(user.email)
})
```

### With Relationships
```typescript
test('user with posts', async ({ assert }) => {
  const user = await UserFactory
    .with('posts', 3)
    .create()
  
  await user.load('posts')
  assert.lengthOf(user.posts, 3)
})

test('nested relationships', async ({ assert }) => {
  const user = await UserFactory
    .with('posts', 3, (post) => {
      post.with('comments', 2)
    })
    .create()
  
  await user.load('posts.comments')
  assert.lengthOf(user.posts, 3)
  assert.lengthOf(user.posts[0].comments, 2)
})
```

### Using States
```typescript
test('admin user', async ({ assert }) => {
  const admin = await UserFactory
    .apply('admin')
    .create()
  
  assert.equal(admin.role, 'admin')
})

test('multiple states', async ({ assert }) => {
  const user = await UserFactory
    .apply('admin')
    .apply('unverified')
    .create()
  
  assert.equal(user.role, 'admin')
  assert.isFalse(user.emailVerified)
})
```

### Merging Attributes
```typescript
test('custom attributes', async ({ assert }) => {
  const user = await UserFactory
    .merge({
      email: 'custom@example.com',
      firstName: 'John',
      lastName: 'Doe'
    })
    .create()
  
  assert.equal(user.email, 'custom@example.com')
  assert.equal(user.firstName, 'John')
})

test('multiple records with merge', async ({ assert }) => {
  const users = await UserFactory
    .merge([
      { email: 'user1@example.com' },
      { email: 'user2@example.com' },
      { email: 'user3@example.com' }
    ])
    .createMany(3)
  
  assert.lengthOf(users, 3)
  assert.equal(users[0].email, 'user1@example.com')
})
```

### Make vs Create
```typescript
test('make without persisting', async ({ assert }) => {
  // Make creates instance without saving to database
  const user = await UserFactory.make()
  
  assert.notExists(user.id)
  assert.exists(user.email)
})

test('create with persistence', async ({ assert }) => {
  // Create saves to database
  const user = await UserFactory.create()
  
  assert.exists(user.id)
  
  const found = await User.find(user.id)
  assert.equal(found.email, user.email)
})
```

### Stubbing
```typescript
test('stubbed data', async () => {
  // Returns plain object without model instance
  const userData = await UserFactory.stubbed()
  
  // Useful for API testing
  const response = await client.post('/users').json(userData)
})
```

## Database Seeding

### Creating Seeders
```typescript
// database/seeders/user_seeder.ts
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { UserFactory } from '#database/factories/user_factory'
import { PostFactory } from '#database/factories/post_factory'

export default class UserSeeder extends BaseSeeder {
  async run() {
    // Create admin user
    await UserFactory
      .apply('admin')
      .merge({
        email: 'admin@example.com',
        username: 'admin'
      })
      .create()

    // Create regular users with posts
    await UserFactory
      .with('posts', 3)
      .createMany(10)

    // Create test users
    const testUsers = await UserFactory
      .apply('unverified')
      .createMany(5)

    // Create posts for test users
    for (const user of testUsers) {
      await PostFactory
        .merge({ userId: user.id })
        .createMany(2)
    }
  }
}
```

### Running Seeders
```bash
# Run all seeders
node ace db:seed

# Run specific seeder
node ace db:seed --files="database/seeders/user_seeder.ts"

# Run seeders in specific environment
NODE_ENV=development node ace db:seed
```

## Testing Best Practices

### 1. Use Factories for All Test Data
```typescript
// Good
const user = await UserFactory.create()

// Avoid
const user = await User.create({
  email: 'test@example.com',
  name: 'Test User',
  password: 'password'
})
```

### 2. Reset Sequences in Tests
```typescript
test.group('User tests', (group) => {
  group.each.setup(async () => {
    // Reset sequences for consistent tests
    emailSequence = 0
    orderSequence = 1000
  })
})
```

### 3. Use States for Variations
```typescript
// Define common variations as states
.state('premium', (user) => {
  user.plan = 'premium'
  user.features = ['unlimited-storage', 'priority-support']
})

// Use in tests
const premiumUser = await UserFactory.apply('premium').create()
```

### 4. Keep Factories Focused
```typescript
// Good: Single responsibility
export const UserFactory = factory.define(User, async ({ faker }) => {
  return {
    email: faker.internet.email(),
    name: faker.person.fullName()
  }
}).build()

// Avoid: Too much logic in factory
export const UserFactory = factory.define(User, async ({ faker }) => {
  // Don't put business logic here
  const user = { ... }
  await validateUser(user)
  await sendEmail(user)
  return user
}).build()
```

### 5. Use Callbacks Sparingly
```typescript
// Good: Simple setup
.after('create', async (factory, model) => {
  await model.related('profile').create({ bio: 'Test bio' })
})

// Avoid: Complex logic in callbacks
.after('create', async (factory, model) => {
  // Too much business logic
  await processPayment(model)
  await updateInventory(model)
  await notifyUsers(model)
})
```

## Factory Organization

### Directory Structure
```
database/factories/
├── user_factory.ts
├── auth/
│   ├── role_factory.ts
│   └── permission_factory.ts
├── blog/
│   ├── post_factory.ts
│   ├── comment_factory.ts
│   └── category_factory.ts
├── shop/
│   ├── product_factory.ts
│   ├── order_factory.ts
│   └── order_item_factory.ts
└── index.ts  // Export all factories
```

### Index File
```typescript
// database/factories/index.ts
export { UserFactory } from './user_factory.js'
export { RoleFactory } from './auth/role_factory.js'
export { PermissionFactory } from './auth/permission_factory.js'
export { PostFactory } from './blog/post_factory.js'
export { CommentFactory } from './blog/comment_factory.js'
export { ProductFactory } from './shop/product_factory.js'
export { OrderFactory } from './shop/order_factory.js'
```

## Faker.js Common Methods

### Person Data
```typescript
faker.person.firstName()
faker.person.lastName()
faker.person.fullName()
faker.person.gender()
faker.person.jobTitle()
faker.person.bio()
```

### Internet Data
```typescript
faker.internet.email()
faker.internet.username()
faker.internet.password()
faker.internet.avatar()
faker.internet.url()
faker.internet.ipv4()
```

### Lorem Text
```typescript
faker.lorem.word()
faker.lorem.words(5)
faker.lorem.sentence()
faker.lorem.sentences(3)
faker.lorem.paragraph()
faker.lorem.paragraphs(3)
faker.lorem.text()
```

### Numbers and Dates
```typescript
faker.number.int({ min: 1, max: 100 })
faker.number.float({ min: 0, max: 1, fractionDigits: 2 })
faker.date.past()
faker.date.future()
faker.date.between({ from: '2020-01-01', to: '2023-12-31' })
faker.date.birthdate({ min: 18, max: 65 })
```

### Commerce
```typescript
faker.commerce.productName()
faker.commerce.price()
faker.commerce.department()
faker.commerce.productDescription()
```

### Company
```typescript
faker.company.name()
faker.company.catchPhrase()
faker.company.buzzPhrase()
```

### Address
```typescript
faker.location.streetAddress()
faker.location.city()
faker.location.state()
faker.location.zipCode()
faker.location.country()
faker.location.latitude()
faker.location.longitude()
```

## Common Patterns

### Unique Values
```typescript
const usedEmails = new Set<string>()

export const UserFactory = factory
  .define(User, async ({ faker }) => {
    let email: string
    do {
      email = faker.internet.email()
    } while (usedEmails.has(email))
    usedEmails.add(email)
    
    return { email, name: faker.person.fullName() }
  })
  .build()
```

### Realistic Data Relationships
```typescript
export const OrderFactory = factory
  .define(Order, async ({ faker }) => {
    const createdAt = faker.date.past()
    const status = faker.helpers.arrayElement(['pending', 'processing', 'shipped', 'delivered'])
    
    let shippedAt = null
    let deliveredAt = null
    
    if (status === 'shipped' || status === 'delivered') {
      shippedAt = faker.date.between({ from: createdAt, to: new Date() })
    }
    
    if (status === 'delivered') {
      deliveredAt = faker.date.between({ from: shippedAt!, to: new Date() })
    }
    
    return {
      orderNumber: faker.string.alphanumeric(10),
      status,
      createdAt,
      shippedAt,
      deliveredAt
    }
  })
  .build()
```

## Performance Considerations

### Bulk Creation
```typescript
// Efficient: Single query
const users = await UserFactory.createMany(100)

// Inefficient: Multiple queries
const users = []
for (let i = 0; i < 100; i++) {
  users.push(await UserFactory.create())
}
```

### Lazy Loading
```typescript
// Only create related data when needed
const user = await UserFactory.create()

// Later, if needed
if (needsPosts) {
  await PostFactory
    .merge({ userId: user.id })
    .createMany(5)
}
```

## Troubleshooting

### Common Issues

1. **Unique constraint violations**
   - Use sequences or faker's unique methods
   - Clear database between tests

2. **Relationship errors**
   - Ensure parent models exist before creating relations
   - Use proper foreign key values

3. **Performance issues**
   - Use `createMany` for bulk operations
   - Avoid unnecessary callbacks
   - Consider using `make` instead of `create` when persistence isn't needed

4. **Flaky tests**
   - Reset sequences and state between tests
   - Use transactions for test isolation
   - Avoid hardcoded values

## Best Practices Summary

1. **Keep factories simple** - Focus on generating valid data
2. **Use states for variations** - Define common scenarios as states
3. **Leverage Faker.js** - Use appropriate faker methods for realistic data
4. **Test isolation** - Reset state between tests
5. **Performance** - Use bulk operations when possible
6. **Organization** - Group related factories in subdirectories
7. **Documentation** - Comment complex factory logic
8. **Reusability** - Export and reuse factories across tests
9. **Type safety** - Use TypeScript for factory definitions
10. **Maintenance** - Keep factories updated with model changes