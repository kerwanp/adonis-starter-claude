# AGENTS.md - Models Documentation

## Models Overview

This directory contains all Lucid ORM models for the AdonisJS application. Models represent database tables and define relationships, validations, and data transformations.

## Model Principles

### Active Record Pattern

Lucid ORM follows the Active Record pattern where models handle both data representation and database operations.

### Naming Convention

- Models should be named in PascalCase singular form
- Database tables use snake_case plural form
- Examples: `User` model → `users` table, `OrderItem` model → `order_items` table

## Model Structure

### Basic Model Structure

```typescript
import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class User extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare email: string

  @column()
  declare name: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
```

### Column Decorators

#### Basic Columns

```typescript
export default class Product extends BaseModel {
  @column()
  declare name: string

  @column()
  declare price: number

  @column()
  declare quantity: number

  @column()
  declare isActive: boolean
}
```

#### Column Options

```typescript
export default class User extends BaseModel {
  @column({ 
    columnName: 'user_email',  // Custom database column name
    serializeAs: 'emailAddress' // Custom JSON serialization name
  })
  declare email: string

  @column({ 
    serializeAs: null  // Exclude from JSON serialization
  })
  declare password: string

  @column({
    prepare: (value: string) => value.toLowerCase(),  // Transform before save
    consume: (value: string) => value.toUpperCase()   // Transform after fetch
  })
  declare code: string
}
```

## Relationships

### One-to-Many

```typescript
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import Post from '#models/post'

export default class User extends BaseModel {
  @hasMany(() => Post)
  declare posts: HasMany<typeof Post>
}
```

### Many-to-One (Belongs To)

```typescript
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export default class Post extends BaseModel {
  @column()
  declare userId: number

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>
}
```

### Many-to-Many

```typescript
import { BaseModel, column, manyToMany } from '@adonisjs/lucid/orm'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import Role from '#models/role'

export default class User extends BaseModel {
  @manyToMany(() => Role, {
    pivotTable: 'user_roles',
    pivotTimestamps: true,
    pivotColumns: ['assigned_by']  // Additional pivot columns
  })
  declare roles: ManyToMany<typeof Role>
}
```

### Has-One

```typescript
import { BaseModel, hasOne } from '@adonisjs/lucid/orm'
import type { HasOne } from '@adonisjs/lucid/types/relations'
import Profile from '#models/profile'

export default class User extends BaseModel {
  @hasOne(() => Profile)
  declare profile: HasOne<typeof Profile>
}
```

### Polymorphic Relations

```typescript
import { BaseModel, morphMany } from '@adonisjs/lucid/orm'
import type { MorphMany } from '@adonisjs/lucid/types/relations'
import Comment from '#models/comment'

export default class Post extends BaseModel {
  @morphMany(() => Comment, {
    name: 'commentable'
  })
  declare comments: MorphMany<typeof Comment>
}
```

## Model Hooks

### Lifecycle Hooks

```typescript
import { BaseModel, beforeSave, afterCreate } from '@adonisjs/lucid/orm'
import hash from '@adonisjs/core/services/hash'

export default class User extends BaseModel {
  @beforeSave()
  static async hashPassword(user: User) {
    if (user.$dirty.password) {
      user.password = await hash.make(user.password)
    }
  }

  @afterCreate()
  static async sendWelcomeEmail(user: User) {
    // Send welcome email logic
  }
}
```

### Available Hooks

- `@beforeSave()` - Before insert or update
- `@afterSave()` - After insert or update
- `@beforeCreate()` - Before insert only
- `@afterCreate()` - After insert only
- `@beforeUpdate()` - Before update only
- `@afterUpdate()` - After update only
- `@beforeDelete()` - Before delete
- `@afterDelete()` - After delete
- `@beforeFind()` - Before find query
- `@afterFind()` - After find query
- `@beforeFetch()` - Before fetch query
- `@afterFetch()` - After fetch query
- `@beforePaginate()` - Before pagination query
- `@afterPaginate()` - After pagination query

## Query Scopes

### Local Scopes

```typescript
import { BaseModel, scope } from '@adonisjs/lucid/orm'
import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'

export default class Post extends BaseModel {
  static published = scope((query: ModelQueryBuilderContract<typeof Post>) => {
    query.where('status', 'published')
  })

  static byAuthor = scope((
    query: ModelQueryBuilderContract<typeof Post>, 
    authorId: number
  ) => {
    query.where('author_id', authorId)
  })
}

// Usage
const posts = await Post
  .query()
  .apply((scopes) => scopes.published())
  .apply((scopes) => scopes.byAuthor(userId))
```

### Global Scopes

```typescript
export default class Product extends BaseModel {
  static boot() {
    if (this.booted) {
      return
    }

    super.boot()

    this.addGlobalScope('active', (builder) => {
      builder.where('is_active', true)
    })
  }
}
```

## Computed Properties

```typescript
import { BaseModel, column, computed } from '@adonisjs/lucid/orm'

export default class User extends BaseModel {
  @column()
  declare firstName: string

  @column()
  declare lastName: string

  @computed()
  get fullName() {
    return `${this.firstName} ${this.lastName}`
  }
}
```

## Model Serialization

### Custom Serialization

```typescript
export default class User extends BaseModel {
  serializeExtras() {
    return {
      posts_count: this.$extras.posts_count,
      full_name: `${this.firstName} ${this.lastName}`
    }
  }

  serialize() {
    return {
      ...super.serialize(),
      custom_field: 'custom value'
    }
  }
}
```

### Serialization Groups

```typescript
export default class User extends BaseModel {
  @column({ 
    serializeAs: 'email',
    serialize: (value, _, model) => {
      // Only include email for admin users
      return model.$context.isAdmin ? value : undefined
    }
  })
  declare email: string
}
```

## Model Queries

### Basic Queries

```typescript
// Find by primary key
const user = await User.find(1)

// Find or fail
const user = await User.findOrFail(1)

// Find by column
const user = await User.findBy('email', 'user@example.com')

// Find many
const users = await User.findMany([1, 2, 3])

// All records
const users = await User.all()

// First record
const user = await User.first()

// First or fail
const user = await User.firstOrFail()
```

### Query Builder

```typescript
// Where clauses
const users = await User
  .query()
  .where('is_active', true)
  .where('age', '>', 18)
  .orderBy('created_at', 'desc')
  .limit(10)

// Relationships
const users = await User
  .query()
  .preload('posts', (query) => {
    query.where('status', 'published')
  })
  .preload('profile')

// Aggregates
const count = await User.query().count('* as total')
const sum = await User.query().sum('points as total')
const avg = await User.query().avg('age as average')
```

### Pagination

```typescript
const users = await User
  .query()
  .where('is_active', true)
  .paginate(page, limit)

// Returns paginated result with metadata
// {
//   data: User[],
//   meta: {
//     total: number,
//     per_page: number,
//     current_page: number,
//     last_page: number,
//     first_page: number,
//     first_page_url: string,
//     last_page_url: string,
//     next_page_url: string | null,
//     previous_page_url: string | null
//   }
// }
```

## Model Creation and Updates

### Creating Records

```typescript
// Create and save
const user = await User.create({
  email: 'user@example.com',
  name: 'John Doe'
})

// Create multiple
const users = await User.createMany([
  { email: 'user1@example.com', name: 'User 1' },
  { email: 'user2@example.com', name: 'User 2' }
])

// Build without saving
const user = new User()
user.email = 'user@example.com'
user.name = 'John Doe'
await user.save()
```

### Updating Records

```typescript
// Update by instance
const user = await User.find(1)
user.name = 'Updated Name'
await user.save()

// Update or create
const user = await User.updateOrCreate(
  { email: 'user@example.com' },  // Search attributes
  { name: 'John Doe', age: 30 }    // Values to update/create
)

// Mass update
await User
  .query()
  .where('is_active', false)
  .update({ deleted_at: DateTime.now() })
```

### Deleting Records

```typescript
// Delete by instance
const user = await User.find(1)
await user.delete()

// Mass delete
await User
  .query()
  .where('is_active', false)
  .delete()

// Soft deletes (requires setup)
await user.softDelete()
```

## Validation in Models

```typescript
export default class User extends BaseModel {
  @beforeSave()
  static async validate(user: User) {
    if (!user.email.includes('@')) {
      throw new Error('Invalid email format')
    }

    if (user.age && user.age < 18) {
      throw new Error('User must be 18 or older')
    }
  }
}
```

## Model Factories

Model factories are used for generating test data. See [AGENTS.md](../../database/factories/AGENTS.md) for comprehensive factory documentation.

### Quick Example
```typescript
// database/factories/user_factory.ts
import factory from '@adonisjs/lucid/factories'
import User from '#models/user'

export const UserFactory = factory
  .define(User, async ({ faker }) => {
    return {
      email: faker.internet.email(),
      name: faker.person.fullName(),
      password: 'password123'
    }
  })
  .relation('posts', () => PostFactory)
  .build()
```

## Best Practices

1. **Keep models focused** - Models should only contain database-related logic
2. **Use hooks wisely** - Don't put business logic in hooks, use Actions instead
3. **Avoid N+1 queries** - Always preload relationships when needed
4. **Use scopes for reusable queries** - Create scopes for commonly used query conditions
5. **Validate data** - Use model hooks for data integrity, validators for user input
6. **Index foreign keys** - Always add database indexes on foreign key columns
7. **Use transactions** - Wrap related operations in database transactions
8. **Type your relationships** - Always include TypeScript types for relationships
9. **Serialize carefully** - Hide sensitive fields from JSON output
10. **Test thoroughly** - Write tests for models, especially hooks and scopes

## Creating New Models

Use the Ace CLI to generate models:

```bash
# Create model only
node ace make:model User

# Create model with migration
node ace make:model User -m

# Create model with controller and migration
node ace make:model User -c -m

# Create model with factory
node ace make:model User --factory
```

Options:

- `-m, --migration` - Generate migration file
- `-c, --controller` - Generate controller file
- `-f, --factory` - Generate factory file
