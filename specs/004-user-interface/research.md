# Research: User Interface & Interactions

**Feature**: 004-user-interface
**Date**: 2026-01-08
**Purpose**: Document technology decisions and best practices for React frontend implementation

## Technology Decisions

### 1. Build Tool: Vite 5.x

**Decision**: Use Vite as the build tool and development server.

**Rationale**:
- Native ES modules for instant HMR (Hot Module Replacement)
- Zero-config TypeScript support
- Optimized production builds with Rollup
- First-class React support via @vitejs/plugin-react
- Constitution specifies "React + Vite" in technology stack

**Alternatives Considered**:
- Create React App (CRA): Deprecated, slow build times, ejection complexity
- Next.js: SSR overkill for SPA, adds deployment complexity
- Webpack: Manual configuration required, slower HMR

### 2. Component Library: shadcn/ui

**Decision**: Use shadcn/ui components copied into the project.

**Rationale**:
- Constitution mandates shadcn/ui for this project
- Components are copied, not installed as dependencies (full ownership)
- Built on Radix UI primitives for accessibility (WCAG compliance)
- Tailwind CSS integration matches project styling approach
- Customizable without version lock-in

**Component Selection** (from spec requirements):
| shadcn Component | Use Case | FR Reference |
|-----------------|----------|--------------|
| Table | Issue list display | FR-004 |
| Dialog | Create/edit modals | FR-011, FR-018 |
| AlertDialog | Delete confirmation | FR-021 |
| Form | react-hook-form integration | FR-012 |
| Input | Text fields | FR-012 |
| Textarea | Description field | FR-012 |
| Select | Dropdowns (status, severity) | FR-014, FR-015, FR-028, FR-029 |
| Card | Dashboard counts | FR-035 |
| Button | Actions throughout | FR-010, FR-011, FR-037 |
| Badge | Severity/status indicators | FR-005, FR-006 |
| Pagination | Issue list navigation | FR-008 |
| Toast | Success/error notifications | FR-039, FR-042 |

### 3. Styling: Tailwind CSS 3.x

**Decision**: Use Tailwind CSS utility classes for all styling.

**Rationale**:
- Required by shadcn/ui
- Utility-first approach enables rapid UI development
- Built-in responsive design utilities (mobile-first)
- CSS variables for theming consistency
- Small bundle size with PurgeCSS

**Configuration Approach**:
```javascript
// tailwind.config.js
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Map to spec requirements (FR-005, FR-006)
        severity: {
          minor: "hsl(var(--muted))",      // gray
          major: "hsl(var(--warning))",    // yellow/amber
          critical: "hsl(var(--destructive))" // red
        },
        status: {
          open: "hsl(var(--primary))",     // blue
          in_progress: "hsl(var(--warning))", // yellow
          resolved: "hsl(var(--success))"  // green
        }
      }
    }
  }
}
```

### 4. Form Handling: react-hook-form + Zod

**Decision**: Use react-hook-form with Zod schema validation.

**Rationale**:
- Constitution mandates this combination
- Uncontrolled inputs for performance (no re-renders on typing)
- Zod schemas shared between client and can match server validation
- shadcn Form component provides integration wrapper
- Type-safe form values with TypeScript inference

**Schema Definition Pattern**:
```typescript
// Shared validation schema
const issueSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  description: z.string().min(1, "Description is required").max(10000),
  site: z.string().min(1, "Site is required").max(200),
  severity: z.enum(["minor", "major", "critical"]),
  status: z.enum(["open", "in_progress", "resolved"])
});

type IssueFormData = z.infer<typeof issueSchema>;
```

### 5. State Management: React Hooks (useState/useEffect)

**Decision**: Use React's built-in hooks for state management. No external state library.

**Rationale**:
- Simple application with limited state complexity
- 2 users, no real-time sync requirements
- Avoids Redux/Zustand/Jotai learning curve and bundle size
- Constitution emphasizes pragmatic choices for 2-week timeline
- Custom hooks encapsulate related state and logic

**State Architecture**:
```
App State
├── issues: Issue[]           # Current page of issues
├── pagination: Pagination    # Page, pageSize, total
├── filters: FilterState      # search, status, severity
├── dashboard: DashboardData  # Status/severity counts
├── modals: ModalState        # Open/close, editing issue
└── loading/error states      # Per-operation loading
```

### 6. API Client: Fetch with Custom Wrapper

**Decision**: Use native fetch API with a typed wrapper function.

**Rationale**:
- No additional dependencies (axios not needed)
- TypeScript generics for type-safe responses
- Simple error handling wrapper
- Matches backend JSON response format

**API Client Pattern**:
```typescript
const API_BASE = import.meta.env.VITE_API_URL || '';

async function api<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options
  });

  if (!response.ok) {
    const error = await response.json();
    throw new ApiError(response.status, error);
  }

  return response.json();
}
```

### 7. Testing: Vitest + React Testing Library

**Decision**: Use Vitest for unit tests and React Testing Library for component tests.

**Rationale**:
- Vitest integrates natively with Vite (shared config)
- Faster than Jest for Vite projects
- React Testing Library encourages accessible testing patterns
- jsdom for browser API simulation

**Test Strategy**:
| Test Type | Tool | Focus |
|-----------|------|-------|
| Unit | Vitest | Utility functions, schemas, hooks |
| Component | RTL + Vitest | Component rendering, user interactions |
| Integration | RTL + MSW | Full user flows with mocked API |

### 8. Development Server Proxy

**Decision**: Configure Vite proxy to forward API requests to backend.

**Rationale**:
- Avoids CORS issues during development
- Frontend runs on port 5173, backend on port 3000
- Production: frontend served from same origin as API

**Vite Configuration**:
```typescript
// vite.config.ts
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      },
      '/health': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
});
```

### 9. Production Deployment Strategy

**Decision**: Build frontend, copy to server/public, serve via Express.

**Rationale**:
- Single deployment artifact (server with embedded frontend)
- No separate static hosting required
- Simplifies AWS EC2 deployment
- Backend already exists at known URL

**Build Process**:
```bash
# Build frontend
cd frontend && npm run build

# Copy to server
cp -r dist/* ../server/public/

# Server serves static files
app.use(express.static('public'));
app.get('*', (req, res) => res.sendFile('index.html'));
```

### 10. Debounce Implementation

**Decision**: Custom useDebounce hook for search input.

**Rationale**:
- FR-025 specifies 300ms debounce
- Simple implementation (no lodash dependency)
- Reusable hook pattern

**Implementation**:
```typescript
function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
```

## Best Practices Applied

### shadcn/ui Component Patterns

1. **Import from project, not package**: `import { Button } from "@/components/ui/button"`
2. **Use cn() for conditional classes**: `className={cn("base", condition && "modifier")}`
3. **Compose Form with react-hook-form**: Use FormField, FormItem, FormControl wrappers
4. **Toast via Sonner or built-in**: Use toast() function for notifications

### React Component Organization

1. **Single responsibility**: Each component handles one concern
2. **Props over internal state**: Lift state to parent when shared
3. **Custom hooks for logic**: Extract API calls and state management
4. **TypeScript interfaces**: Define props and state types explicitly

### Error Handling Strategy

1. **Try/catch in API calls**: Wrap all fetch operations
2. **Error boundaries**: Catch rendering errors (optional for pilot)
3. **User-friendly messages**: Map API errors to readable text (FR-042)
4. **Loading states**: Show indicators during async operations

### Responsive Design Approach

1. **Mobile-first**: Start with mobile layout, add larger breakpoints
2. **Tailwind breakpoints**: sm (640px), md (768px), lg (1024px), xl (1280px)
3. **Horizontal scroll for tables**: Allow table overflow on mobile (FR-046)
4. **Full-width modals on mobile**: Dialogs adapt to viewport (FR-047)

## Dependencies Summary

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-select": "^2.0.0",
    "@radix-ui/react-alert-dialog": "^1.0.5",
    "@radix-ui/react-slot": "^1.0.2",
    "@radix-ui/react-label": "^2.0.2",
    "react-hook-form": "^7.49.0",
    "@hookform/resolvers": "^3.3.0",
    "zod": "^3.22.0",
    "lucide-react": "^0.300.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.0.0",
    "tailwind-merge": "^2.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "vitest": "^1.0.0",
    "@testing-library/react": "^14.0.0",
    "@testing-library/jest-dom": "^6.0.0",
    "jsdom": "^23.0.0"
  }
}
```

## Open Questions Resolved

| Question | Decision | Rationale |
|----------|----------|-----------|
| State management library? | None (React hooks) | Complexity not justified for 2 users |
| Routing library? | None (single page) | No multi-page navigation needed |
| Data fetching library? | None (custom fetch wrapper) | TanStack Query overkill for simple CRUD |
| Animation library? | None (CSS transitions) | shadcn provides built-in transitions |
| Date formatting? | Native Intl.DateTimeFormat | No date-fns/moment needed |
