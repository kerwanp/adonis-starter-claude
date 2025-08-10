# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Commands

- `yarn typecheck` - Typecheck and lint everything
- `yarn format` - Format all files using Prettier
- `yarn lint` - Lint all files using ESLint
- `yarn typecheck` - Type checking all files
- `yarn test` - Run all tests
- `yarn test --files="<file_path>"` - Run specific test file
- `yarn dev` - Start development server
- `yarn build` - Build for production

### Testing

```bash
# Run all tests
yarn test

# Run a single test file
yarn test --files="<file_path>"
```

### Development environment

- Frontend dev server: <http://localhost:3333>
- PostgreSQL Database:
  - Host: localhost
  - Port: 5432
  - Username: adonis
  - Password: adonis
- Redis Database
  - Host: localhost
  - Port: 6379

### Testing

```bash
# Run all tests
yarn test

# Run specific test file
node ace test tests/unit/example.spec.ts

# Run tests with watch mode
yarn test --watch
```

### Database Management

```bash
# Run migrations
node ace migration:run

# Rollback migrations
node ace migration:rollback

# Create new migration
node ace make:migration migration_name

# Create model
node ace make:model ModelName
```

### Common Ace Commands

```bash
# Create controller
node ace make:controller ControllerName

# Create middleware
node ace make:middleware MiddlewareName

# List all routes
node ace list:routes

# Generate app key
node ace generate:key
```

## Architecture Overview

### Tech Stack

- **Backend**: AdonisJS v6 with TypeScript
- **Frontend**: React 19 with InertiaJS for SPA-like experience
- **Database**: PostgreSQL with Lucid ORM
- **Build**: Vite for frontend bundling
- **Testing**: Japa framework

### Key Architectural Patterns

#### Backend Structure

The application follows MVC architecture with:

- **Models** in `app/models/` - Lucid ORM models with Active Record pattern (see @app/models/AGENTS.md for detailed guidelines)
- **Controllers** in `app/controllers/` - Handle HTTP requests (see @app/controllers/AGENTS.md for detailed guidelines)
- **Actions** in `app/actions/` - Business logic layer (see @app/actions/AGENTS.md for detailed guidelines)
- **Middleware** in `app/middleware/` - Request/response interceptors (see @app/middleware/AGENTS.md for detailed guidelines)
- **Validators** in `app/validators/` - Form and API validation using VineJS (see @app/validators/AGENTS.md for detailed guidelines)
- **Exceptions** in `app/exceptions/` - Custom error handling (see @app/exceptions/AGENTS.md for detailed guidelines)

#### Frontend Structure

React application in `inertia/` directory (see @inertia/AGENTS.md for detailed guidelines):

- **Pages** in `inertia/pages/` - React components that map to routes
- **Components** in `inertia/components/` - Reusable React components
- **Shared data** via Inertia props from backend controllers

#### Routing and Data Flow

1. Routes defined in `start/routes.ts` map URLs to controller actions (see @start/AGENTS.md for detailed guidelines)
2. Controllers return Inertia responses with `inertia.render('PageName', props)`
3. Inertia automatically hydrates the React component with props
4. Form submissions use Inertia's `router.post()` for SPA-like navigation

#### Authentication

- Session-based auth configured in `config/auth.ts`
- User model with email/password authentication
- Auth middleware (`auth`) protects routes requiring login
- Guest middleware (`guest`) for routes only accessible to non-authenticated users

#### Database Patterns

- Migrations in `database/migrations/` for schema versioning (see @database/migrations/AGENTS.md for detailed guidelines)
- Models extend `BaseModel` from Lucid ORM
- Relationships defined using decorators (@hasMany, @belongsTo, etc.)
- Query builder pattern for complex queries
- Factories in `database/factories/` for test data generation (see @database/factories/AGENTS.md for detailed guidelines)

### Import Aliases

The project uses `#` prefix for absolute imports:

- `#controllers/*` → `app/controllers/*`
- `#models/*` → `app/models/*`
- `#middleware/*` → `app/middleware/*`
- `#services/*` → `app/services/*`
- `#exceptions/*` → `app/exceptions/*`

### Environment Configuration

- Environment variables validated in `start/env.ts` (see @start/AGENTS.md for detailed guidelines)
- Configuration files in `config/` directory consume env vars (see @config/AGENTS.md for detailed guidelines)
- Database connection uses `DB_*` environment variables
- Session secret uses `APP_KEY` (generate with `node ace generate:key`)

### Middleware Stack

Global middleware (applied to all routes):

- Static file serving
- CORS handling
- Vite integration for HMR
- Inertia middleware for SPA behavior

Route-specific middleware:

- Body parser for form/JSON data
- Session management
- Shield for security headers
- Authentication checks

### Testing Strategy

- Unit tests for isolated business logic
- Functional tests for HTTP endpoints and actions
- Database transactions for test isolation
- Test files follow `*.spec.ts` pattern in `tests/` directory

For comprehensive testing guidelines, patterns, and requirements, see @tests/AGENTS.md.

## Documentation Structure

This project includes comprehensive documentation for each major component:

### Backend Documentation
- **@app/models/AGENTS.md** - Lucid ORM models, relationships, scopes, and database patterns
- **@app/controllers/AGENTS.md** - HTTP request handling, response patterns, and controller conventions  
- **@app/actions/AGENTS.md** - Business logic patterns, action structure, and testing requirements
- **@app/middleware/AGENTS.md** - HTTP middleware, authentication, security, and request processing
- **@app/validators/AGENTS.md** - Form validation, VineJS patterns, and error handling
- **@app/exceptions/AGENTS.md** - Error handling, custom exceptions, and HTTP status codes

### Database Documentation
- **@database/migrations/AGENTS.md** - Database schema migrations, data transformations, and rollback strategies
- **@database/factories/AGENTS.md** - Test data generation, model factories, and seeding patterns

### Configuration Documentation
- **@config/AGENTS.md** - Application configuration, environment variables, and service setup
- **@start/AGENTS.md** - Application bootstrap, routing, middleware registration, and startup patterns

### Frontend Documentation
- **@inertia/AGENTS.md** - React components, Inertia.js patterns, forms, and UI development

### Testing Documentation
- **@tests/AGENTS.md** - Testing strategies, patterns, and comprehensive testing requirements

Each AGENTS.md file provides detailed guidelines, examples, and best practices for working with that specific part of the codebase. Always reference the appropriate documentation when working in each area.

## Important rules

- **Problems should be fixed and not ignored**: You **MUST NOT** use `any`, `ts-ignore` or `eslint-disable` to skip a problem.
- **ALL ACTIONS MUST BE TESTED**: Every action in `app/actions/` MUST have comprehensive functional tests in `tests/functional/actions/`. No action should be committed without tests.
- When you are given convention/rules instructions you **MUST** store it in your memory inside @CLAUDE.md or the proper @AGENTS.md file.

## Workflow

**CRITICAL: You MUST ALWAYS commit changes after completing ANY task or making ANY modifications to the codebase.**

### Mandatory Commit Process

After making ANY changes (no matter how small):

1. **ALWAYS run the full validation suite:**
   - `yarn test` - Every test must pass, no tests should be skipped
   - `yarn format` - Files must be properly formatted
   - `yarn lint` - Files must be properly linted
   - `yarn typecheck` - TypeScript must compile without errors
   - `yarn build` - Application must build successfully

2. **ALWAYS commit your changes** using the commit conventions below

### When to Commit

You MUST commit after:

- Creating new files or directories
- Modifying existing files
- Adding features or fixing bugs
- Updating documentation
- Refactoring code
- Adding tests
- ANY change to the codebase whatsoever

**NO EXCEPTIONS: Every task completion requires a commit.**

### Commit convention

- Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for commit messages.
- All tests must pass before committing. Always run `yarn test`, `yarn format`, `yarn lint` and `yarn typecheck` before committing
- Never commit secrets, credentials or API keys
- Never use `git push --force` on the main branch
- Use `git push --force-with-lease` for feature branches if needed
- Always verify current branch before force operations
