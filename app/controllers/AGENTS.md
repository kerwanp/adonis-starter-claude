# AGENTS.md - Controller Documentation

## Controllers Overview

This directory contains all HTTP controllers for the AdonisJS application. Controllers handle incoming HTTP requests and return responses.

## Controller Conventions

### Naming

- Controllers should be named in PascalCase with `Controller` suffix
- Example: `UsersController`, `AuthController`, `ProductsController`

### Structure

```typescript
import type { HttpContext } from '@adonisjs/core/http'

export default class ExampleController {
  async index({ request, response, view }: HttpContext) {
    // List resources
  }

  async show({ params, inertia }: HttpContext) {
    // Show single resource
  }

  async store({ request, response }: HttpContext) {
    // Create new resource
  }

  async update({ params, request, response }: HttpContext) {
    // Update existing resource
  }

  async destroy({ params, response }: HttpContext) {
    // Delete resource
  }
}
```

### Method Naming

- `index` - Display list of resources
- `show` - Display single resource
- `store` - Create new resource
- `update` - Update existing resource
- `destroy` - Delete resource
- Custom actions should use descriptive camelCase names

### Methods

Controller methods are the entrypoint for HTTP request. Their goal is to validate the input, execute actions and return a response.

Controller methods should not contain any business logic and should instead use Actions.

```typescript
export default class AuthController {
  constructor(
    private registerUserAction: RegisterUserAction
  ) {}

  async register({ request, inertia }: HttpContext) {
    const payload = await request.validateUsing(registerUserValidator)

    // Business logic is inside an action
    const user = await this.registerUserAction.handle(payload)

    return inertia.redirect().toRoute('dashboard')
  }
}
```

#### Inertia Responses (for React frontend)

```typescript
return inertia.render('PageName', {
  prop1: value1,
  prop2: value2
})
```

#### API Responses

```typescript
return {
  data: result,
  message: 'Success'
}
```

### Validation

Use request validation in controller methods:

```typescript
const payload = await request.validateUsing(createUserValidator)
```

### Authentication

Use auth middleware or check in controller:

```typescript
show({ auth, params }: HttpContext) {
  const user = auth.getUserOrFail()
}
```

## Creating New Controllers

Use the Ace CLI to generate controllers:

```bash
node ace make:controller ControllerName
```

Options:

- `--resource` - Generate resourceful controller with CRUD methods
- `--api` - Generate API controller (no create/edit methods)
