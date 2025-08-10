# Architecture Overview

This document serves as a critical, living template designed to equip agents with a rapid and comprehensive understanding of the codebase's architecture, enabling efficient navigation and effective contribution from day one. Update this document as the codebase evolves.

## 1. Project Structure

This section provides a high-level overview of the project's directory and file structure, categorised by architectural layer or major functional area. It is essential for quickly navigating the codebase, locating relevant files, and understanding the overall organization and separation of concerns.

```
adonis-starter/
├── app/                  # Core application logic (MVC pattern)
│   ├── controllers/      # HTTP request handlers
│   ├── exceptions/       # Custom error handling and exception classes
│   ├── middleware/       # Request/response interceptors
│   │   ├── auth_middleware.ts         # Authentication enforcement
│   │   ├── guest_middleware.ts        # Guest-only routes
│   │   ├── silent_auth_middleware.ts  # Passive auth check
│   │   └── container_bindings_middleware.ts # DI bindings
│   └── models/           # Lucid ORM models (Active Record pattern)
│       └── user.ts       # User authentication model
├── bin/                  # Executable scripts
│   ├── console.ts        # CLI commands runner
│   ├── server.ts         # HTTP server bootstrap
│   └── test.ts           # Test runner
├── config/               # Application configuration files
│   ├── app.ts            # Core app settings and encryption
│   ├── auth.ts           # Authentication configuration
│   ├── bodyparser.ts     # Request body parsing settings
│   ├── cors.ts           # CORS policy configuration
│   ├── database.ts       # PostgreSQL connection settings
│   ├── hash.ts           # Password hashing configuration
│   ├── inertia.ts        # InertiaJS SPA configuration
│   ├── logger.ts         # Logging configuration
│   ├── session.ts        # Session management settings
│   ├── shield.ts         # Security headers and CSRF
│   ├── static.ts         # Static file serving
│   └── vite.ts           # Asset bundling configuration
├── database/             # Database-related files
│   └── migrations/       # Schema version control
│       └── *_create_users_table.ts
├── inertia/              # React frontend application
│   ├── app/              # Application bootstrapping
│   │   ├── app.tsx       # Client-side hydration
│   │   └── ssr.tsx       # Server-side rendering
│   ├── components/       # Reusable React components
│   ├── css/              # Global styles
│   │   └── app.css       # Base styles and resets
│   ├── pages/            # Page components (route endpoints)
│   │   ├── home.tsx      # Landing page
│   │   └── errors/       # Error page components
│   │       ├── not_found.tsx      # 404 handler
│   │       └── server_error.tsx   # 5xx handler
│   └── tsconfig.json     # Frontend TypeScript config
├── resources/            # Server-side templates
│   └── views/            # Edge.js templates
│       └── inertia_layout.edge # HTML shell for SPA
├── start/                # Application bootstrapping
│   ├── env.ts            # Environment variable validation
│   ├── kernel.ts         # Middleware registration
│   └── routes.ts         # Route definitions
├── tests/                # Test suites
│   ├── bootstrap.ts      # Test framework setup
│   ├── unit/             # Unit tests (2s timeout)
│   └── functional/       # Integration tests (30s timeout)
├── .claude/              # Claude Code configuration
├── .github/              # GitHub Actions CI/CD
├── .yarn/                # Yarn Berry configuration
├── ace.js                # AdonisJS CLI configuration
├── adonisrc.ts           # AdonisJS runtime configuration
├── eslint.config.js      # Code linting rules
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── vite.config.ts        # Vite bundler configuration
├── yarn.lock             # Dependency lock file
├── CLAUDE.md             # Claude Code instructions
└── ARCHITECTURE.md       # This document
```

## 2. High-Level System Diagram

The application follows a traditional MVC architecture with server-side rendering enhanced by InertiaJS for SPA-like navigation:

```
[Browser Client]
      ↕
[Inertia.js Bridge] ← (Hydration/Navigation)
      ↕
[React Components] ← (Props from Server)
      ↕
[AdonisJS Server]
      ↕
[Middleware Stack]
      ↕
[Route Handlers/Controllers]
      ↕
[Lucid ORM Models]
      ↕
[PostgreSQL Database]
```

### Data Flow:
1. **Initial Request**: Browser → Server → Edge Template → React Hydration
2. **Navigation**: Inertia intercepts → XHR Request → JSON Response → React Update
3. **Forms**: Inertia Form → Server Validation → Database → Response

## 3. Core Components

### 3.1. Frontend

**Name**: React SPA with InertiaJS

**Description**: Modern React 19 application providing a rich user interface with SPA-like navigation without building a separate API. Pages receive props directly from backend controllers, eliminating the need for state management libraries or API clients.

**Technologies**: 
- React 19 with TypeScript
- InertiaJS for server-driven SPA behavior
- Tailwind CSS (via CDN)
- Vite for HMR and bundling

**Deployment**: Bundled with backend, served as static assets

### 3.2. Backend Services

#### 3.2.1. AdonisJS Application Server

**Name**: Core Web Application

**Description**: Full-featured MVC framework handling authentication, session management, database operations, and serving both API-like responses (via Inertia) and static assets. Implements comprehensive security middleware and provides CLI tooling via Ace commands.

**Technologies**: 
- Node.js with TypeScript
- AdonisJS v6 Framework
- Edge.js templating (for layout shell)
- Lucid ORM (Active Record pattern)

**Deployment**: Node.js process (development: HMR enabled, production: compiled JavaScript)

## 4. Data Stores

### 4.1. Primary Database

**Name**: PostgreSQL Database

**Type**: PostgreSQL (Relational)

**Purpose**: Primary data persistence for user accounts, application data, and session storage if configured

**Key Schemas/Collections**: 
- `users` - User authentication and profile data
- `migrations` - Schema version tracking
- Additional tables added via migrations as needed

**Connection**: Configured via environment variables (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_DATABASE)

### 4.2. Session Store

**Name**: Cookie-based Sessions

**Type**: Encrypted browser cookies

**Purpose**: Maintains user sessions for authentication state and temporary data storage between requests

**Configuration**: 2-hour expiry, httpOnly, secure in production

## 5. External Integrations / APIs

Currently, the starter template has no external integrations configured. Common additions include:

- **Payment Processing**: Stripe, PayPal integration points ready
- **Email Service**: Can integrate with SendGrid, AWS SES, or SMTP
- **File Storage**: S3, GCS, or local storage via AdonisJS Drive
- **Authentication Providers**: OAuth2 ready (Google, GitHub, etc.)

## 6. Deployment & Infrastructure

**Environment Management**: 
- Development: `.env` file with validated environment variables
- Production: Environment variables from hosting platform

**Key Services Required**:
- Node.js 20+ runtime
- PostgreSQL database instance
- Static asset serving (can use CDN)
- Process manager (PM2, systemd, or container orchestration)

**CI/CD Pipeline**: GitHub Actions ready (configure in `.github/workflows/`)

**Build Process**:
```bash
yarn install        # Install dependencies
yarn build          # Compile TypeScript and bundle assets
node ace migration:run  # Run database migrations
yarn start          # Start production server
```

**Monitoring & Logging**: 
- Development: Pretty console output via pino-pretty
- Production: JSON logs to file/stdout
- Ready for integration with monitoring services

## 7. Security Considerations

**Authentication**: 
- Session-based authentication with secure cookies
- Password hashing using scrypt algorithm
- Email-based user identification

**Authorization**: 
- Middleware-based route protection
- Role-based access control ready to implement

**Security Features**:
- CSRF protection enabled
- XSS protection via content security headers
- SQL injection prevention via parameterized queries (Lucid ORM)
- Rate limiting ready to configure
- CORS policy configured
- Secure session cookies in production
- HSTS headers for HTTPS enforcement

**Data Protection**:
- Passwords hashed with scrypt
- Session data encrypted
- Environment secrets validation
- Sensitive fields excluded from serialization

## 8. Development & Testing Environment

**Local Setup Instructions**:
```bash
# Clone repository
git clone <repository-url>
cd adonis-starter

# Install dependencies
yarn install

# Configure environment
cp .env.example .env
# Edit .env with your database credentials

# Run migrations
node ace migration:run

# Start development server
yarn dev
```

**Testing Frameworks**: 
- Japa test runner with AdonisJS integration
- Assert library for assertions
- HTTP testing utilities included

**Code Quality Tools**:
- ESLint with AdonisJS configuration
- Prettier for code formatting
- TypeScript for type safety
- Pre-configured VSCode settings

**Development Features**:
- Hot Module Replacement (HMR) for instant feedback
- Automatic server restart on backend changes
- TypeScript compilation with SWC for speed
- Ace CLI for scaffolding and migrations

## 9. Future Considerations / Roadmap

**Potential Enhancements**:
- Implement comprehensive user roles and permissions system
- Add email verification and password reset flows
- Integrate job queue for background processing
- Implement real-time features with WebSockets
- Add API endpoints for mobile app support
- Configure rate limiting and DDoS protection
- Set up automated backup strategies
- Implement full-text search capabilities
- Add multi-tenancy support if needed

**Technical Debt**:
- Minimal initial routing - needs expansion for real application
- No API documentation - consider adding OpenAPI/Swagger
- Basic error pages - enhance user experience
- No automated testing in CI/CD pipeline yet

## 10. Project Identification

**Project Name**: AdonisJS Starter Template

**Repository URL**: [To be updated with actual repository URL]

**Primary Contact/Team**: [To be updated with team information]

**Date of Last Update**: 2025-01-10

**Version**: 0.0.0 (Initial setup)

## 11. Glossary / Acronyms

**Ace**: AdonisJS command-line interface for running tasks and commands

**Edge**: Template engine used by AdonisJS for server-side rendering

**HMR**: Hot Module Replacement - development feature for instant updates

**Inertia**: Protocol for building SPAs without building an API

**Lucid**: AdonisJS ORM for database interactions

**MVC**: Model-View-Controller architectural pattern

**ORM**: Object-Relational Mapping - database abstraction layer

**SPA**: Single Page Application - client-side navigation without full page reloads

**SSR**: Server-Side Rendering - rendering React components on the server

**CSRF**: Cross-Site Request Forgery - security vulnerability

**CORS**: Cross-Origin Resource Sharing - browser security feature

**HSTS**: HTTP Strict Transport Security - forces HTTPS connections

**DI**: Dependency Injection - design pattern for managing dependencies

**XSS**: Cross-Site Scripting - security vulnerability

**JWT**: JSON Web Tokens - authentication token format (not used in this starter, uses sessions instead)