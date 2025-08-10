# AGENTS.md - Frontend Documentation

## Frontend Overview

This directory contains the React frontend application built with Inertia.js for seamless server-side rendering and SPA-like navigation. The frontend integrates tightly with the AdonisJS backend.

## Architecture Principles

### Inertia.js Philosophy
- Server-side routing with client-side navigation
- No need for separate API endpoints for pages
- Props passed directly from controllers to React components
- Form submissions handled by Inertia with automatic error handling

### Component Structure
- **Pages** in `pages/` - Full page components that correspond to routes
- **Shared components** - Reusable UI components (when created)
- **Layouts** - Page layout components for consistent structure

## Page Components

### Basic Page Structure
```typescript
import { Head } from '@inertiajs/react'

interface PageProps {
  // Define your page props here
  user?: User
  posts: Post[]
}

export default function ExamplePage({ user, posts }: PageProps) {
  return (
    <>
      <Head>
        <title>Page Title</title>
        <meta name="description" content="Page description" />
      </Head>
      
      <div className="container mx-auto px-4">
        <h1 className="text-2xl font-bold mb-4">Page Content</h1>
        {/* Component JSX */}
      </div>
    </>
  )
}
```

### Page Props TypeScript Interface
Always define TypeScript interfaces for page props:

```typescript
interface HomePageProps {
  user?: {
    id: number
    email: string
    name: string
  }
  flash?: {
    success?: string
    error?: string
  }
}

export default function Home({ user, flash }: HomePageProps) {
  // Component implementation
}
```

## Forms and Data Handling

### Using Inertia Forms
```typescript
import { useForm } from '@inertiajs/react'

interface FormData {
  email: string
  password: string
  remember: boolean
}

export default function LoginForm() {
  const { data, setData, post, processing, errors, reset } = useForm<FormData>({
    email: '',
    password: '',
    remember: false,
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    post('/login', {
      onFinish: () => reset('password'),
    })
  }

  return (
    <form onSubmit={submit}>
      <div className="mb-4">
        <label htmlFor="email" className="block text-sm font-medium mb-2">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={data.email}
          onChange={(e) => setData('email', e.target.value)}
          className="w-full px-3 py-2 border rounded-md"
          required
        />
        {errors.email && (
          <p className="text-red-600 text-sm mt-1">{errors.email}</p>
        )}
      </div>

      <div className="mb-4">
        <label htmlFor="password" className="block text-sm font-medium mb-2">
          Password
        </label>
        <input
          id="password"
          type="password"
          value={data.password}
          onChange={(e) => setData('password', e.target.value)}
          className="w-full px-3 py-2 border rounded-md"
          required
        />
        {errors.password && (
          <p className="text-red-600 text-sm mt-1">{errors.password}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={processing}
        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50"
      >
        {processing ? 'Signing in...' : 'Sign in'}
      </button>
    </form>
  )
}
```

### Form Validation Errors
Inertia automatically handles validation errors from the backend:

```typescript
// Errors are automatically available in the errors object
const { data, setData, post, errors } = useForm({
  email: '',
  password: '',
})

// Display errors for specific fields
{errors.email && (
  <div className="text-red-600 text-sm">{errors.email}</div>
)}

// Display all errors
{Object.keys(errors).length > 0 && (
  <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
    <ul className="list-disc list-inside text-red-600 text-sm">
      {Object.values(errors).map((error, index) => (
        <li key={index}>{error}</li>
      ))}
    </ul>
  </div>
)}
```

## Navigation

### Inertia Links
```typescript
import { Link } from '@inertiajs/react'

// Basic link
<Link href="/dashboard" className="text-blue-600 hover:text-blue-800">
  Dashboard
</Link>

// Link with method (for logout, etc.)
<Link
  href="/logout"
  method="post"
  as="button"
  className="text-red-600 hover:text-red-800"
>
  Logout
</Link>

// Link with confirmation
<Link
  href={`/posts/${post.id}`}
  method="delete"
  onBefore={() => confirm('Are you sure you want to delete this post?')}
  className="text-red-600 hover:text-red-800"
>
  Delete
</Link>
```

### Programmatic Navigation
```typescript
import { router } from '@inertiajs/react'

// Navigate to a page
const handleClick = () => {
  router.visit('/dashboard')
}

// Navigate with data
const handleSubmit = () => {
  router.post('/posts', {
    title: 'New Post',
    content: 'Post content'
  })
}

// Navigate with callback
router.visit('/dashboard', {
  onSuccess: () => {
    console.log('Navigation successful')
  },
  onError: (errors) => {
    console.log('Navigation failed', errors)
  }
})
```

## State Management

### Using React State
```typescript
import { useState, useEffect } from 'react'

export default function Counter() {
  const [count, setCount] = useState(0)
  
  useEffect(() => {
    // Side effects here
    document.title = `Count: ${count}`
  }, [count])

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>
        Increment
      </button>
    </div>
  )
}
```

### Sharing State Between Pages
Use Inertia's shared data feature:

```typescript
// In the backend controller
return inertia.render('dashboard', {
  posts: posts,
}, {
  // Shared data available on all pages
  user: auth.user,
  flash: session.flashMessages.all()
})
```

```typescript
// Access shared data in components
import { usePage } from '@inertiajs/react'

interface SharedProps {
  user?: User
  flash?: FlashMessages
}

export default function Header() {
  const { props } = usePage<SharedProps>()
  const { user, flash } = props

  return (
    <header>
      {user && <span>Welcome, {user.name}</span>}
      {flash?.success && (
        <div className="alert alert-success">{flash.success}</div>
      )}
    </header>
  )
}
```

## Flash Messages

### Displaying Flash Messages
```typescript
import { usePage } from '@inertiajs/react'

interface FlashMessages {
  success?: string
  error?: string
  warning?: string
  info?: string
}

export default function FlashMessage() {
  const { props } = usePage()
  const flash = props.flash as FlashMessages

  if (!flash) return null

  return (
    <div className="fixed top-4 right-4 z-50">
      {flash.success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-2">
          {flash.success}
        </div>
      )}
      {flash.error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-2">
          {flash.error}
        </div>
      )}
      {flash.warning && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded mb-2">
          {flash.warning}
        </div>
      )}
      {flash.info && (
        <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded mb-2">
          {flash.info}
        </div>
      )}
    </div>
  )
}
```

## UI Components with shadcn/ui

### Setup and Configuration

The project uses [shadcn/ui](https://ui.shadcn.com/) for pre-built, accessible React components built on top of Radix UI and styled with Tailwind CSS v4.

#### Configuration
- **Config file**: `components.json` in project root
- **Style**: "new-york" variant
- **Base color**: neutral
- **Icon library**: Lucide React
- **Component path**: `inertia/components/ui/`
- **Utils path**: `inertia/lib/utils.ts`

#### Adding Components
```bash
# Add individual components
yarn shadcn add button
yarn shadcn add input
yarn shadcn add card
yarn shadcn add dialog

# Add multiple components at once
yarn shadcn add button input card dialog
```

### Using shadcn/ui Components

#### Basic Button Component
```typescript
import { Button } from '@/components/ui/button'

export default function ExamplePage() {
  return (
    <div className="space-y-4">
      <Button variant="default" size="default">
        Default Button
      </Button>
      <Button variant="destructive" size="sm">
        Delete
      </Button>
      <Button variant="outline" size="lg">
        Outline Button
      </Button>
      <Button variant="ghost">
        Ghost Button
      </Button>
    </div>
  )
}
```

#### Form Components
```typescript
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function ContactForm() {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Contact Us</CardTitle>
        <CardDescription>
          Send us a message and we'll get back to you.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" placeholder="Your name" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="your@email.com" />
        </div>
        <Button type="submit" className="w-full">
          Send Message
        </Button>
      </CardContent>
    </Card>
  )
}
```

#### Dialog/Modal Components
```typescript
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

export default function ConfirmDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete Account</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you absolutely sure?</DialogTitle>
          <DialogDescription>
            This action cannot be undone. This will permanently delete your
            account and remove your data from our servers.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end space-x-2">
          <Button variant="outline">Cancel</Button>
          <Button variant="destructive">Delete</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
```

### Customizing shadcn/ui Components

#### Extending Component Variants
```typescript
// inertia/components/ui/button.tsx (after running yarn shadcn add button)
import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
        outline: 'border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
        // Custom variants
        success: 'bg-green-600 text-white shadow hover:bg-green-700',
        warning: 'bg-yellow-600 text-white shadow hover:bg-yellow-700',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-md px-8',
        icon: 'h-9 w-9',
        // Custom sizes
        xl: 'h-12 rounded-md px-10 text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

// Usage with custom variants
<Button variant="success" size="xl">
  Save Changes
</Button>
```

#### Creating Composite Components
```typescript
// inertia/components/forms/search-input.tsx
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

interface SearchInputProps {
  placeholder?: string
  onSearch?: (query: string) => void
}

export function SearchInput({ placeholder = "Search...", onSearch }: SearchInputProps) {
  const [query, setQuery] = React.useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch?.(query)
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm items-center space-x-2">
      <Input
        type="search"
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <Button type="submit" size="icon">
        <Search className="h-4 w-4" />
      </Button>
    </form>
  )
}
```

### Integration with Inertia Forms

```typescript
import { useForm } from '@inertiajs/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface LoginFormData {
  email: string
  password: string
  remember: boolean
}

export default function LoginPage() {
  const { data, setData, post, processing, errors } = useForm<LoginFormData>({
    email: '',
    password: '',
    remember: false,
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    post('/login')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Sign In</CardTitle>
        </CardHeader>
        <CardContent>
          {Object.keys(errors).length > 0 && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>
                {Object.values(errors)[0]}
              </AlertDescription>
            </Alert>
          )}
          
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={data.email}
                onChange={(e) => setData('email', e.target.value)}
                className={errors.email ? 'border-red-500' : ''}
              />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={data.password}
                onChange={(e) => setData('password', e.target.value)}
                className={errors.password ? 'border-red-500' : ''}
              />
              {errors.password && (
                <p className="text-sm text-red-500">{errors.password}</p>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full" 
              disabled={processing}
            >
              {processing ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

### Available shadcn/ui Components

#### Form Components
- `Button` - Various button styles and sizes
- `Input` - Text inputs with proper styling
- `Label` - Form labels with proper accessibility
- `Textarea` - Multi-line text input
- `Select` - Dropdown select component
- `Checkbox` - Styled checkbox input
- `RadioGroup` - Radio button groups
- `Switch` - Toggle switch component
- `Slider` - Range slider input

#### Layout Components
- `Card` - Content container with header/footer
- `Separator` - Visual content separator
- `Sheet` - Slide-out panel component
- `Tabs` - Tabbed interface component
- `Accordion` - Collapsible content sections

#### Navigation Components
- `Breadcrumb` - Navigation breadcrumbs
- `NavigationMenu` - Main navigation component
- `Pagination` - Page navigation controls
- `Command` - Command palette interface

#### Feedback Components
- `Alert` - Alert messages with variants
- `AlertDialog` - Modal confirmation dialogs  
- `Dialog` - General purpose modals
- `Popover` - Floating content containers
- `Tooltip` - Hover information tooltips
- `Toast` - Notification messages

#### Data Display
- `Avatar` - User avatar component
- `Badge` - Small status indicators
- `Progress` - Progress bar component
- `Skeleton` - Loading state placeholders
- `Table` - Data table component

### Best Practices for shadcn/ui

1. **Always use the cn() utility** for combining classes:
   ```typescript
   import { cn } from '@/lib/utils'
   
   <Button className={cn('custom-class', someCondition && 'conditional-class')}>
     Click me
   </Button>
   ```

2. **Extend components when needed** rather than modifying the original:
   ```typescript
   // Good: Create a custom variant
   const CustomButton = ({ className, ...props }) => (
     <Button className={cn('bg-brand text-white', className)} {...props} />
   )
   ```

3. **Use forwardRef for custom components**:
   ```typescript
   const CustomInput = React.forwardRef<
     React.ElementRef<typeof Input>,
     React.ComponentPropsWithoutRef<typeof Input>
   >(({ className, ...props }, ref) => (
     <Input className={cn('custom-styles', className)} ref={ref} {...props} />
   ))
   ```

4. **Follow accessibility guidelines** provided by Radix UI components

5. **Keep component imports organized**:
   ```typescript
   // Group shadcn/ui imports
   import { Button } from '@/components/ui/button'
   import { Input } from '@/components/ui/input'
   import { Card, CardContent, CardHeader } from '@/components/ui/card'
   
   // Then other imports
   import { useForm } from '@inertiajs/react'
   ```

## Styling with Tailwind CSS

### Component Styling Patterns
```typescript
// Base component with Tailwind classes
export default function Button({ 
  children, 
  variant = 'primary', 
  size = 'md',
  ...props 
}: ButtonProps) {
  const baseClasses = 'inline-flex items-center justify-center rounded-md font-medium transition-colors'
  
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700',
    secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300',
    danger: 'bg-red-600 text-white hover:bg-red-700'
  }
  
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  }
  
  const className = `${baseClasses} ${variants[variant]} ${sizes[size]}`
  
  return (
    <button className={className} {...props}>
      {children}
    </button>
  )
}
```

### Responsive Design
```typescript
export default function ResponsiveGrid({ items }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map(item => (
        <div key={item.id} className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
          <p className="text-gray-600">{item.description}</p>
        </div>
      ))}
    </div>
  )
}
```

## Loading States

### Page-Level Loading
```typescript
import { router } from '@inertiajs/react'
import { useState } from 'react'

export default function MyPage() {
  const [isLoading, setIsLoading] = useState(false)

  const handleAction = () => {
    setIsLoading(true)
    router.post('/api/action', data, {
      onFinish: () => setIsLoading(false)
    })
  }

  return (
    <div>
      <button 
        onClick={handleAction}
        disabled={isLoading}
        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {isLoading ? 'Processing...' : 'Submit'}
      </button>
    </div>
  )
}
```

### Global Loading Indicator
```typescript
// In your main layout or app component
import { router } from '@inertiajs/react'
import { useState, useEffect } from 'react'

export default function App({ children }) {
  const [isNavigating, setIsNavigating] = useState(false)

  useEffect(() => {
    const handleStart = () => setIsNavigating(true)
    const handleFinish = () => setIsNavigating(false)

    router.on('start', handleStart)
    router.on('finish', handleFinish)

    return () => {
      router.off('start', handleStart)
      router.off('finish', handleFinish)
    }
  }, [])

  return (
    <>
      {isNavigating && (
        <div className="fixed top-0 left-0 right-0 h-1 bg-blue-600 animate-pulse z-50" />
      )}
      {children}
    </>
  )
}
```

## Error Handling

### Error Pages
```typescript
// inertia/pages/errors/not_found.tsx
export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-900">404</h1>
        <p className="text-xl text-gray-600 mt-4">Page not found</p>
        <a 
          href="/"
          className="mt-6 inline-block bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700"
        >
          Go Home
        </a>
      </div>
    </div>
  )
}
```

### Error Boundaries
```typescript
import React, { Component, ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  }

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo)
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600">Something went wrong</h1>
            <button
              onClick={() => this.setState({ hasError: false })}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
```

## Performance Optimization

### Code Splitting
```typescript
import { lazy, Suspense } from 'react'

// Lazy load heavy components
const HeavyComponent = lazy(() => import('./HeavyComponent'))

export default function MyPage() {
  return (
    <div>
      <h1>My Page</h1>
      <Suspense fallback={<div>Loading...</div>}>
        <HeavyComponent />
      </Suspense>
    </div>
  )
}
```

### Memoization
```typescript
import { memo, useMemo } from 'react'

interface ExpensiveListProps {
  items: Item[]
  filter: string
}

const ExpensiveList = memo(({ items, filter }: ExpensiveListProps) => {
  const filteredItems = useMemo(() => {
    return items.filter(item => 
      item.title.toLowerCase().includes(filter.toLowerCase())
    )
  }, [items, filter])

  return (
    <ul>
      {filteredItems.map(item => (
        <li key={item.id}>{item.title}</li>
      ))}
    </ul>
  )
})
```

## Testing Frontend Components

### Component Testing with Testing Library
```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import LoginForm from '../pages/auth/login'

// Mock Inertia
jest.mock('@inertiajs/react', () => ({
  useForm: () => ({
    data: { email: '', password: '' },
    setData: jest.fn(),
    post: jest.fn(),
    processing: false,
    errors: {}
  })
}))

describe('LoginForm', () => {
  test('renders login form', () => {
    render(<LoginForm />)
    
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
  })

  test('submits form when button is clicked', () => {
    const mockPost = jest.fn()
    
    // Mock the useForm hook to return our mock function
    jest.mocked(require('@inertiajs/react').useForm).mockReturnValue({
      data: { email: 'test@example.com', password: 'password' },
      setData: jest.fn(),
      post: mockPost,
      processing: false,
      errors: {}
    })

    render(<LoginForm />)
    
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))
    
    expect(mockPost).toHaveBeenCalledWith('/login', expect.any(Object))
  })
})
```

## Directory Structure Best Practices

### Recommended Structure
```
inertia/
├── pages/                      # Page components (correspond to routes)
│   ├── auth/
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── dashboard/
│   │   ├── index.tsx
│   │   └── settings.tsx
│   ├── posts/
│   │   ├── index.tsx
│   │   ├── show.tsx
│   │   ├── create.tsx
│   │   └── edit.tsx
│   └── errors/
│       ├── 404.tsx
│       └── 500.tsx
├── components/                 # Shared components
│   ├── ui/                    # Basic UI components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── modal.tsx
│   │   └── index.ts           # Export all UI components
│   ├── forms/                 # Form-specific components
│   │   ├── contact-form.tsx
│   │   └── user-form.tsx
│   └── layouts/               # Layout components
│       ├── app-layout.tsx
│       ├── auth-layout.tsx
│       └── guest-layout.tsx
├── hooks/                      # Custom React hooks
│   ├── use-auth.ts
│   ├── use-flash.ts
│   └── use-debounce.ts
├── types/                      # TypeScript type definitions
│   ├── index.ts
│   ├── auth.ts
│   └── api.ts
├── utils/                      # Utility functions
│   ├── format.ts
│   ├── validation.ts
│   └── constants.ts
├── app/                        # Inertia setup files
│   ├── app.tsx                # Main app component
│   └── ssr.tsx                # SSR setup
├── css/
│   └── app.css                # Global styles
└── AGENTS.md                   # This documentation
```

## Best Practices

### Component Design
1. **Single Responsibility**: Each component should have one clear purpose
2. **Props Interface**: Always define TypeScript interfaces for props
3. **Default Props**: Use default parameters instead of defaultProps
4. **Composition over Inheritance**: Prefer composition patterns
5. **Accessible**: Include proper ARIA labels and keyboard navigation

### State Management
1. **Keep State Local**: Only lift state up when necessary
2. **Immutable Updates**: Always create new objects/arrays for state updates
3. **Effect Dependencies**: Be explicit about useEffect dependencies
4. **Custom Hooks**: Extract reusable stateful logic into custom hooks

### Performance
1. **Lazy Loading**: Use React.lazy for route-level code splitting
2. **Memoization**: Use memo, useMemo, and useCallback judiciously
3. **List Keys**: Always provide stable, unique keys for list items
4. **Bundle Size**: Monitor bundle size and avoid unnecessary dependencies

### Styling
1. **Utility First**: Use Tailwind utility classes for styling
2. **Component Variants**: Create reusable component variants
3. **Responsive Design**: Design mobile-first with responsive breakpoints
4. **Accessibility**: Ensure adequate color contrast and focus indicators

### Error Handling
1. **Error Boundaries**: Wrap components that might fail
2. **Graceful Degradation**: Provide fallbacks for failed operations
3. **User Feedback**: Show clear error messages to users
4. **Error Reporting**: Log errors for debugging in development

### TypeScript
1. **Strict Mode**: Use strict TypeScript configuration
2. **Type Everything**: Avoid `any` type, use proper interfaces
3. **Generic Components**: Use generics for reusable components
4. **Props Validation**: Define comprehensive prop interfaces

### Testing
1. **Test User Behavior**: Test what users see and do, not implementation
2. **Mock External Dependencies**: Mock Inertia and API calls
3. **Accessibility Testing**: Include accessibility in your test suite
4. **Integration Tests**: Test component integration, not just units

## Inertia-Specific Guidelines

### Form Handling
- Always use Inertia's `useForm` hook for forms
- Handle validation errors automatically with Inertia
- Use proper HTTP methods (POST, PUT, DELETE) for different actions
- Include CSRF protection (handled automatically by Inertia)

### Navigation
- Use `<Link>` component for internal navigation
- Use `router.visit()` for programmatic navigation
- Handle loading states during navigation
- Use appropriate HTTP methods for different link types

### Data Flow
- Pass data from controllers as props to page components
- Use shared data for information needed across multiple pages
- Minimize client-side state for data that comes from the server
- Use optimistic updates carefully and with proper error handling

### SEO and Meta Tags
- Use `<Head>` component to set page titles and meta tags
- Include Open Graph and Twitter Card meta tags
- Set appropriate canonical URLs
- Use structured data when relevant

This documentation should be updated as the application grows and new patterns emerge.