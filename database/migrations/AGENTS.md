# AGENTS.md - Database Migrations Documentation

## Migrations Overview

This directory contains database migrations that define and modify your database schema over time. Migrations provide version control for your database, allowing you to evolve your schema safely across different environments.

## Migration Principles

### Purpose
- Version control database schema changes
- Provide reproducible database state across environments
- Enable safe rollbacks when needed
- Track database evolution over time
- Ensure consistent database structure in development, staging, and production

### Migration Philosophy
- Each migration should be atomic and reversible
- Migrations should be tested thoroughly before deployment
- Use descriptive names that clearly indicate the change
- Never modify existing migrations that have been deployed

## Migration Structure

### Basic Migration Pattern
```typescript
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'table_name'

  async up() {
    // Define the forward migration
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })
    })
  }

  async down() {
    // Define the rollback migration
    this.schema.dropTable(this.tableName)
  }
}
```

### Migration Naming Convention
- Migrations are named with timestamp prefix: `YYYYMMDDHHMISS_descriptive_name.ts`
- Use snake_case for migration files
- Be descriptive about the change: `create_users_table`, `add_email_index_to_users`, `rename_status_column_in_orders`

## Creating Tables

### Basic Table Creation
```typescript
export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      // Primary key
      table.increments('id')
      
      // Basic columns
      table.string('email', 254).notNullable().unique()
      table.string('password').notNullable()
      table.string('full_name').nullable()
      table.boolean('is_active').defaultTo(true)
      
      // Timestamps
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

### Complex Table with Foreign Keys
```typescript
export default class extends BaseSchema {
  protected tableName = 'posts'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      
      // Content fields
      table.string('title').notNullable()
      table.text('content').notNullable()
      table.string('slug').notNullable().unique()
      table.enum('status', ['draft', 'published', 'archived']).defaultTo('draft')
      
      // Foreign keys
      table.integer('author_id').unsigned().references('id').inTable('users').onDelete('CASCADE')
      table.integer('category_id').unsigned().references('id').inTable('categories').onDelete('SET NULL').nullable()
      
      // Metadata
      table.json('meta_data').nullable()
      table.integer('view_count').defaultTo(0)
      table.timestamp('published_at').nullable()
      
      // Timestamps
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      
      // Indexes
      table.index(['status', 'published_at'])
      table.index(['author_id'])
      table.index(['category_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

### Table with Full-Text Search
```typescript
export default class extends BaseSchema {
  protected tableName = 'articles'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('title').notNullable()
      table.text('content').notNullable()
      table.string('author').notNullable()
      
      // Full-text search columns
      table.specificType('search_vector', 'tsvector')
      
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      
      // Full-text search index (PostgreSQL)
      table.index(['search_vector'], null, 'gin')
    })

    // Create trigger for automatic search vector updates (PostgreSQL)
    this.schema.raw(`
      CREATE OR REPLACE FUNCTION update_search_vector()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.search_vector := to_tsvector('english', COALESCE(NEW.title, '') || ' ' || COALESCE(NEW.content, ''));
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
      
      CREATE TRIGGER update_articles_search_vector
        BEFORE INSERT OR UPDATE ON articles
        FOR EACH ROW
        EXECUTE FUNCTION update_search_vector();
    `)
  }

  async down() {
    this.schema.raw('DROP TRIGGER IF EXISTS update_articles_search_vector ON articles')
    this.schema.raw('DROP FUNCTION IF EXISTS update_search_vector()')
    this.schema.dropTable(this.tableName)
  }
}
```

## Modifying Tables

### Adding Columns
```typescript
export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('phone_number').nullable()
      table.date('birth_date').nullable()
      table.enum('status', ['active', 'inactive', 'suspended']).defaultTo('active')
      table.timestamp('last_login_at').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('phone_number')
      table.dropColumn('birth_date')
      table.dropColumn('status')
      table.dropColumn('last_login_at')
    })
  }
}
```

### Modifying Columns
```typescript
export default class extends BaseSchema {
  protected tableName = 'products'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      // Change column type
      table.decimal('price', 10, 2).alter()
      
      // Make column not nullable
      table.string('sku').notNullable().alter()
      
      // Change column length
      table.string('name', 500).alter()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.float('price').alter()
      table.string('sku').nullable().alter()
      table.string('name', 255).alter()
    })
  }
}
```

### Renaming Columns
```typescript
export default class extends BaseSchema {
  protected tableName = 'orders'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.renameColumn('order_status', 'status')
      table.renameColumn('order_total', 'total_amount')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.renameColumn('status', 'order_status')
      table.renameColumn('total_amount', 'order_total')
    })
  }
}
```

### Dropping Columns
```typescript
export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('old_field')
      table.dropColumn('deprecated_column')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      // Recreate dropped columns
      table.string('old_field').nullable()
      table.integer('deprecated_column').nullable()
    })
  }
}
```

## Indexes and Constraints

### Adding Indexes
```typescript
export default class extends BaseSchema {
  protected tableName = 'posts'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      // Single column index
      table.index('author_id')
      
      // Composite index
      table.index(['status', 'created_at'], 'posts_status_created_idx')
      
      // Unique index
      table.unique(['slug'], 'posts_slug_unique')
      
      // Partial index (PostgreSQL)
      table.index(['published_at'], 'posts_published_idx', {
        where: 'status = \'published\''
      })
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropIndex('author_id')
      table.dropIndex(['status', 'created_at'], 'posts_status_created_idx')
      table.dropUnique(['slug'], 'posts_slug_unique')
      table.dropIndex(['published_at'], 'posts_published_idx')
    })
  }
}
```

### Foreign Key Constraints
```typescript
export default class extends BaseSchema {
  protected tableName = 'order_items'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      // Add foreign key with cascade delete
      table.foreign('order_id').references('id').inTable('orders').onDelete('CASCADE')
      
      // Add foreign key with set null on delete
      table.foreign('product_id').references('id').inTable('products').onDelete('SET NULL')
      
      // Named foreign key constraint
      table.foreign('user_id', 'fk_order_items_user_id')
        .references('id').inTable('users').onDelete('RESTRICT')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropForeign('order_id')
      table.dropForeign('product_id')
      table.dropForeign(['user_id'], 'fk_order_items_user_id')
    })
  }
}
```

### Check Constraints
```typescript
export default class extends BaseSchema {
  protected tableName = 'products'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      // Price must be positive
      table.check('price >= 0', [], 'price_positive_check')
      
      // Stock must be non-negative
      table.check('stock >= 0', [], 'stock_non_negative_check')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropChecks(['price_positive_check', 'stock_non_negative_check'])
    })
  }
}
```

## Data Migrations

### Seeding Data During Migration
```typescript
export default class extends BaseSchema {
  protected tableName = 'categories'

  async up() {
    // Create table
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('name').notNullable()
      table.string('slug').notNullable().unique()
      table.text('description').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })

    // Seed initial data
    await this.schema.table(this.tableName, (table) => {
      // Insert default categories
    })
    
    // Use raw queries for seeding
    await this.schema.raw(`
      INSERT INTO categories (name, slug, created_at) VALUES
      ('Technology', 'technology', NOW()),
      ('Business', 'business', NOW()),
      ('Lifestyle', 'lifestyle', NOW())
    `)
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

### Data Transformation Migration
```typescript
export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    // Add new column
    this.schema.alterTable(this.tableName, (table) => {
      table.string('username').nullable()
    })

    // Transform existing data
    await this.schema.raw(`
      UPDATE users 
      SET username = LOWER(REPLACE(email, '@', '_at_'))
      WHERE username IS NULL
    `)

    // Make the column non-nullable and unique
    this.schema.alterTable(this.tableName, (table) => {
      table.string('username').notNullable().unique().alter()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('username')
    })
  }
}
```

### Complex Data Migration with Rollback Support
```typescript
export default class extends BaseSchema {
  protected tableName = 'orders'

  async up() {
    // Create backup table for rollback
    await this.schema.raw(`
      CREATE TABLE orders_backup AS 
      SELECT * FROM orders
    `)

    // Add new status column
    this.schema.alterTable(this.tableName, (table) => {
      table.enum('new_status', ['pending', 'processing', 'shipped', 'delivered', 'cancelled']).nullable()
    })

    // Migrate data
    await this.schema.raw(`
      UPDATE orders SET new_status = CASE
        WHEN status = 'new' THEN 'pending'
        WHEN status = 'in_progress' THEN 'processing'
        WHEN status = 'sent' THEN 'shipped'
        WHEN status = 'completed' THEN 'delivered'
        WHEN status = 'rejected' THEN 'cancelled'
        ELSE 'pending'
      END
    `)

    // Drop old column and rename new one
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('status')
    })

    this.schema.alterTable(this.tableName, (table) => {
      table.renameColumn('new_status', 'status')
      table.enum('status', ['pending', 'processing', 'shipped', 'delivered', 'cancelled']).notNullable().alter()
    })

    // Clean up backup
    await this.schema.raw('DROP TABLE orders_backup')
  }

  async down() {
    // Recreate backup table
    await this.schema.raw(`
      CREATE TABLE orders_backup AS 
      SELECT * FROM orders
    `)

    // Add old status column
    this.schema.alterTable(this.tableName, (table) => {
      table.enum('old_status', ['new', 'in_progress', 'sent', 'completed', 'rejected']).nullable()
    })

    // Reverse migrate data
    await this.schema.raw(`
      UPDATE orders SET old_status = CASE
        WHEN status = 'pending' THEN 'new'
        WHEN status = 'processing' THEN 'in_progress'
        WHEN status = 'shipped' THEN 'sent'
        WHEN status = 'delivered' THEN 'completed'
        WHEN status = 'cancelled' THEN 'rejected'
        ELSE 'new'
      END
    `)

    // Replace columns
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('status')
    })

    this.schema.alterTable(this.tableName, (table) => {
      table.renameColumn('old_status', 'status')
      table.enum('status', ['new', 'in_progress', 'sent', 'completed', 'rejected']).notNullable().alter()
    })

    await this.schema.raw('DROP TABLE orders_backup')
  }
}
```

## Advanced Migration Patterns

### Conditional Migrations
```typescript
export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    // Check if column already exists
    const hasColumn = await this.schema.hasColumn(this.tableName, 'email_verified_at')
    
    if (!hasColumn) {
      this.schema.alterTable(this.tableName, (table) => {
        table.timestamp('email_verified_at').nullable()
      })
    }

    // Check if index exists
    const hasIndex = await this.schema.hasIndex(this.tableName, ['email'])
    
    if (!hasIndex) {
      this.schema.alterTable(this.tableName, (table) => {
        table.index(['email'])
      })
    }
  }

  async down() {
    const hasColumn = await this.schema.hasColumn(this.tableName, 'email_verified_at')
    const hasIndex = await this.schema.hasIndex(this.tableName, ['email'])

    this.schema.alterTable(this.tableName, (table) => {
      if (hasColumn) {
        table.dropColumn('email_verified_at')
      }
      
      if (hasIndex) {
        table.dropIndex(['email'])
      }
    })
  }
}
```

### Database-Specific Migrations
```typescript
export default class extends BaseSchema {
  protected tableName = 'search_documents'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('title').notNullable()
      table.text('content').notNullable()
      
      // Database-specific columns
      if (this.schema.client.config.client === 'pg') {
        // PostgreSQL full-text search
        table.specificType('search_vector', 'tsvector')
      } else if (this.schema.client.config.client === 'mysql') {
        // MySQL full-text search
        table.index(['title', 'content'], null, 'fulltext')
      }
      
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })

    // Database-specific operations
    if (this.schema.client.config.client === 'pg') {
      await this.schema.raw(`
        CREATE INDEX search_documents_search_vector_idx ON search_documents USING gin(search_vector);
        
        CREATE OR REPLACE FUNCTION update_search_vector()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.search_vector := to_tsvector('english', COALESCE(NEW.title, '') || ' ' || COALESCE(NEW.content, ''));
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
        
        CREATE TRIGGER update_search_documents_search_vector
          BEFORE INSERT OR UPDATE ON search_documents
          FOR EACH ROW
          EXECUTE FUNCTION update_search_vector();
      `)
    }
  }

  async down() {
    if (this.schema.client.config.client === 'pg') {
      await this.schema.raw('DROP TRIGGER IF EXISTS update_search_documents_search_vector ON search_documents')
      await this.schema.raw('DROP FUNCTION IF EXISTS update_search_vector()')
    }
    
    this.schema.dropTable(this.tableName)
  }
}
```

### Large Data Migrations with Batching
```typescript
export default class extends BaseSchema {
  protected tableName = 'large_table'
  private batchSize = 1000

  async up() {
    // Add new column
    this.schema.alterTable(this.tableName, (table) => {
      table.string('processed_field').nullable()
    })

    // Process data in batches
    let offset = 0
    let hasMore = true

    while (hasMore) {
      const result = await this.schema.raw(`
        UPDATE ${this.tableName} 
        SET processed_field = UPPER(raw_field)
        WHERE id IN (
          SELECT id FROM ${this.tableName} 
          WHERE processed_field IS NULL 
          ORDER BY id 
          LIMIT ${this.batchSize}
        )
      `)

      hasMore = result.rowCount > 0
      offset += this.batchSize

      // Optional: Add progress logging
      console.log(`Processed ${offset} records`)
    }

    // Make column non-nullable
    this.schema.alterTable(this.tableName, (table) => {
      table.string('processed_field').notNullable().alter()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('processed_field')
    })
  }
}
```

## Migration Commands

### Running Migrations
```bash
# Run all pending migrations
node ace migration:run

# Run migrations in production (requires confirmation)
node ace migration:run --force

# Run migrations with verbose output
node ace migration:run --verbose

# Dry run (show what would be executed)
node ace migration:run --dry-run
```

### Rolling Back Migrations
```bash
# Rollback last batch of migrations
node ace migration:rollback

# Rollback to specific batch
node ace migration:rollback --batch=2

# Rollback all migrations
node ace migration:rollback --batch=0

# Force rollback in production
node ace migration:rollback --force
```

### Migration Status
```bash
# Check migration status
node ace migration:status

# List all migrations and their status
node ace migration:list
```

### Creating Migrations
```bash
# Create new migration
node ace make:migration create_users_table

# Create migration with table creation template
node ace make:migration create_posts_table --create=posts

# Create migration with table alteration template
node ace make:migration add_email_to_users --table=users
```

## Testing Migrations

### Migration Testing Strategy
```typescript
import { test } from '@japa/runner'
import Database from '@adonisjs/lucid/services/db'
import { BaseSchema } from '@adonisjs/lucid/schema'

test.group('User Table Migration', (group) => {
  group.each.setup(async () => {
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('creates users table with correct structure', async ({ assert }) => {
    // Import and run migration
    const Migration = await import('../database/migrations/1234567890_create_users_table')
    const migration = new Migration.default()
    
    await migration.up()
    
    // Test table exists
    const hasTable = await Database.schema.hasTable('users')
    assert.isTrue(hasTable)
    
    // Test columns exist
    const hasEmailColumn = await Database.schema.hasColumn('users', 'email')
    const hasPasswordColumn = await Database.schema.hasColumn('users', 'password')
    
    assert.isTrue(hasEmailColumn)
    assert.isTrue(hasPasswordColumn)
    
    // Test constraints
    const tableInfo = await Database.schema.columnInfo('users')
    const emailColumn = tableInfo.find(col => col.name === 'email')
    
    assert.isTrue(emailColumn.unique)
    assert.isFalse(emailColumn.nullable)
  })
  
  test('migration rollback works correctly', async ({ assert }) => {
    const Migration = await import('../database/migrations/1234567890_create_users_table')
    const migration = new Migration.default()
    
    // Run migration
    await migration.up()
    assert.isTrue(await Database.schema.hasTable('users'))
    
    // Rollback migration
    await migration.down()
    assert.isFalse(await Database.schema.hasTable('users'))
  })
})
```

### Data Migration Testing
```typescript
test.group('Data Migration', (group) => {
  group.each.setup(async () => {
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('migrates user status correctly', async ({ assert }) => {
    // Setup test data
    await Database.table('users').insert([
      { email: 'user1@example.com', old_status: 'active' },
      { email: 'user2@example.com', old_status: 'inactive' },
      { email: 'user3@example.com', old_status: 'pending' }
    ])
    
    // Run migration
    const Migration = await import('../database/migrations/1234567890_migrate_user_status')
    const migration = new Migration.default()
    await migration.up()
    
    // Test data transformation
    const users = await Database.from('users').select('*')
    
    const activeUser = users.find(u => u.email === 'user1@example.com')
    const inactiveUser = users.find(u => u.email === 'user2@example.com')
    const pendingUser = users.find(u => u.email === 'user3@example.com')
    
    assert.equal(activeUser.new_status, 'enabled')
    assert.equal(inactiveUser.new_status, 'disabled')
    assert.equal(pendingUser.new_status, 'verification_required')
  })
})
```

### Performance Testing
```typescript
test('migration handles large dataset efficiently', async ({ assert }) => {
  // Create large dataset
  const users = Array.from({ length: 10000 }, (_, i) => ({
    email: `user${i}@example.com`,
    password: 'password',
    created_at: new Date(),
    updated_at: new Date()
  }))
  
  await Database.table('users').insert(users)
  
  // Time the migration
  const start = Date.now()
  
  const Migration = await import('../database/migrations/1234567890_add_username_to_users')
  const migration = new Migration.default()
  await migration.up()
  
  const duration = Date.now() - start
  
  // Assert reasonable performance (adjust based on your requirements)
  assert.isBelow(duration, 30000) // Should complete within 30 seconds
  
  // Verify all records were processed
  const processedCount = await Database.from('users').whereNotNull('username').count('* as total')
  assert.equal(processedCount[0].total, 10000)
}).timeout(60000)
```

## Best Practices

### 1. Always Include Down Methods
```typescript
// Good: Reversible migration
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('posts', (table) => {
      table.increments('id')
      table.string('title').notNullable()
    })
  }

  async down() {
    this.schema.dropTable('posts')
  }
}

// Avoid: Non-reversible migration
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('posts', (table) => {
      table.increments('id')
      table.string('title').notNullable()
    })
  }

  async down() {
    // Empty - can't rollback!
  }
}
```

### 2. Use Transactions for Complex Migrations
```typescript
export default class extends BaseSchema {
  async up() {
    // Wrap complex operations in transaction
    await Database.transaction(async (trx) => {
      await trx.schema.alterTable('users', (table) => {
        table.string('new_field').nullable()
      })
      
      await trx.raw('UPDATE users SET new_field = old_field')
      
      await trx.schema.alterTable('users', (table) => {
        table.dropColumn('old_field')
      })
    })
  }
}
```

### 3. Handle Large Datasets Carefully
```typescript
export default class extends BaseSchema {
  async up() {
    // Process large datasets in batches
    const batchSize = 1000
    let offset = 0
    
    while (true) {
      const records = await Database.from('large_table')
        .limit(batchSize)
        .offset(offset)
      
      if (records.length === 0) break
      
      // Process batch
      for (const record of records) {
        await Database.from('large_table')
          .where('id', record.id)
          .update({ processed: true })
      }
      
      offset += batchSize
    }
  }
}
```

### 4. Test Migrations Thoroughly
- Test both up and down migrations
- Test with production-like data volumes
- Test edge cases and error scenarios
- Verify data integrity after migration

### 5. Document Complex Migrations
```typescript
/**
 * Migration: Restructure user authentication system
 * 
 * This migration:
 * 1. Adds new email_verified_at column
 * 2. Migrates existing email_verified boolean to timestamp
 * 3. Adds password reset token columns
 * 4. Updates indexes for better performance
 * 
 * WARNING: This migration involves data transformation and may take
 * several minutes on large user tables.
 */
export default class extends BaseSchema {
  // Implementation...
}
```

## Troubleshooting

### Common Migration Issues

1. **Foreign Key Constraint Errors**
   - Ensure referenced tables exist before creating foreign keys
   - Use proper order when creating/dropping tables with relationships

2. **Column Already Exists**
   - Check if column exists before adding
   - Use conditional logic for idempotent migrations

3. **Data Loss During Rollback**
   - Always backup data before destructive operations
   - Test rollback migrations thoroughly

4. **Performance Issues**
   - Use batching for large data operations
   - Add indexes before large updates
   - Consider maintenance windows for heavy migrations

5. **Transaction Deadlocks**
   - Keep transactions short
   - Process data in smaller batches
   - Avoid long-running operations in transactions

### Migration Debugging
```typescript
export default class extends BaseSchema {
  async up() {
    try {
      console.log('Starting migration...')
      
      this.schema.createTable(this.tableName, (table) => {
        // Table definition
      })
      
      console.log('Migration completed successfully')
    } catch (error) {
      console.error('Migration failed:', error)
      throw error
    }
  }
}
```

This migration system provides a robust foundation for managing database schema evolution while maintaining data integrity and enabling safe rollbacks when needed.