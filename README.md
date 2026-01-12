# Trial Issue Log

A full-stack clinical trial issue tracking system built as a technical assessment. The application enables trial coordinators to document, track, and resolve compliance and operational issues during clinical trial site visits.

## Live Demo

**Application URL**: http://3.91.69.125:3000/

The application is deployed on AWS (EC2 + RDS PostgreSQL) and accessible via the link above.

---

## Project Overview

This project demonstrates end-to-end software engineering capabilities across four milestones:

| Milestone | Description | Status |
|-----------|-------------|--------|
| 1. API Foundation | Express.js server, PostgreSQL connectivity, health checks | ✅ Complete |
| 2. Core Data Operations | CRUD endpoints, validation, error handling | ✅ Complete |
| 3. Search & Analytics | Full-text search, filtering, dashboard aggregations, CSV import | ✅ Complete |
| 4. User Interface | React SPA with shadcn/ui, forms, state management | ✅ Complete |

### Key Features

- **Issue Management**: Create, view, edit, and delete clinical trial issues
- **Search & Filter**: Full-text search on titles, filter by status/severity
- **Dashboard**: Real-time counts by status and severity
- **CSV Import**: Bulk import with validation and transaction semantics
- **Responsive UI**: Works on desktop, tablet, and mobile

---

## User Interaction Flow

### Issue CRUD Operations

```mermaid
sequenceDiagram
    participant User
    participant React as React UI
    participant API as Express API
    participant DB as PostgreSQL

    User->>React: Click "New Issue"
    React->>React: Open modal dialog
    User->>React: Fill form & submit
    React->>React: Validate with Zod

    alt Validation fails
        React->>User: Show inline errors
    else Validation passes
        React->>API: POST /issues
        API->>API: Validate with Joi
        API->>DB: INSERT INTO issues
        DB->>API: Return created issue
        API->>React: 201 Created
        React->>React: Close modal
        React->>React: Refresh issue list
        React->>User: Show success toast
    end
```

### Search & Filter Flow

```mermaid
sequenceDiagram
    participant User
    participant UI as React UI
    participant API as Express API
    participant DB as PostgreSQL

    User->>UI: Type "consent" in search
    UI->>UI: Debounce 300ms
    UI->>API: GET /issues?q=consent
    API->>DB: SELECT with FTS index
    DB->>API: Matching issues
    API->>UI: Paginated results
    UI->>User: Update table

    User->>UI: Select "Critical" severity
    UI->>API: GET /issues?q=consent&severity=critical
    API->>DB: Combined query
    DB->>API: Filtered results
    API->>UI: Updated list
    UI->>User: Show filtered issues
```

---

## Technology Stack

### Backend

| Technology | Purpose | Why This Choice |
|------------|---------|-----------------|
| **Node.js 18+** | Runtime | LTS stability, async I/O for API workloads |
| **Express.js 4.x** | Web framework | Minimal, battle-tested, fast to implement |
| **PostgreSQL 17.6** | Database | ACID compliance, full-text search, JSON support |
| **pg (node-postgres)** | DB client | Direct SQL control, built-in connection pooling |
| **Joi** | Validation | Declarative schemas, detailed error messages |
| **Multer** | File uploads | Standard Express middleware for multipart/form-data |
| **csv-parse** | CSV parsing | Streaming parser with async iterator support |

### Frontend

| Technology | Purpose | Why This Choice |
|------------|---------|-----------------|
| **React 18** | UI framework | Component model, hooks, concurrent rendering |
| **TypeScript 5.x** | Type safety | Catch errors at compile time, better DX |
| **Vite 5.x** | Build tool | Fast HMR, optimized production builds |
| **Tailwind CSS 4.x** | Styling | Utility-first, consistent design system |
| **shadcn/ui** | Components | Accessible, customizable, copy-paste ownership |
| **react-hook-form** | Forms | Minimal re-renders, easy validation integration |
| **Zod** | Schema validation | TypeScript-first, runtime validation |
| **Radix UI** | Primitives | Accessible, unstyled component primitives |

### Infrastructure

| Technology | Purpose | Why This Choice |
|------------|---------|-----------------|
| **AWS EC2** | Compute | Simple deployment, free tier eligible |
| **AWS RDS** | Database | Managed PostgreSQL, automated backups |
| **PM2** | Process manager | Auto-restart, log management, clustering |

---

## Accessing the Service

### Live Deployment

- **Web UI**: http://3.91.69.125:3000/
- **Health Check**: http://3.91.69.125:3000/health
- **API Base**: http://3.91.69.125:3000/issues

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check with DB status |
| GET | `/issues` | List issues (supports `?q=`, `?status=`, `?severity=`, `?page=`, `?pageSize=`) |
| GET | `/issues/:id` | Get single issue |
| POST | `/issues` | Create issue |
| PUT | `/issues/:id` | Update issue |
| DELETE | `/issues/:id` | Delete issue |
| GET | `/issues/dashboard` | Aggregate counts |
| POST | `/issues/import` | CSV bulk import |

---

## Architecture

```
espresso/
├── server/                 # Backend (Express.js)
│   ├── src/
│   │   ├── index.js        # Entry point, graceful shutdown
│   │   ├── app.js          # Express app, middleware, routes
│   │   ├── config/
│   │   │   ├── database.js # Connection pool, health checks
│   │   │   └── env.js      # Environment validation
│   │   ├── routes/
│   │   │   ├── health.js   # GET /health
│   │   │   └── issues.js   # CRUD, search, dashboard, import
│   │   ├── models/
│   │   │   └── issue.js    # Joi validation schemas
│   │   └── middleware/
│   │       ├── errorHandler.js    # Global error handling
│   │       ├── errorSanitizer.js  # Credential protection
│   │       ├── validation.js      # Request validation
│   │       └── upload.js          # Multer config
│   ├── migrations/         # SQL schema files
│   └── public/             # Frontend build output
│
├── frontend/               # Frontend (React + TypeScript)
│   ├── src/
│   │   ├── App.tsx         # Main component, state management
│   │   ├── components/
│   │   │   ├── ui/         # shadcn components
│   │   │   ├── issues/     # Issue-specific components
│   │   │   ├── dashboard/  # Dashboard cards
│   │   │   └── layout/     # Header, EmptyState
│   │   ├── hooks/          # useDebounce, useToast
│   │   ├── lib/
│   │   │   ├── api.ts      # API client
│   │   │   ├── schemas.ts  # Zod validation
│   │   │   └── utils.ts    # Utilities
│   │   └── types/          # TypeScript interfaces
│   └── dist/               # Production build
│
├── deploy/                 # Deployment scripts
│   ├── deploy-aws.sh       # Initial AWS setup
│   ├── redeploy-aws.sh     # Code updates
│   ├── run-migrations.sh   # Database migrations
│   └── teardown-aws.sh     # Resource cleanup
│
└── specs/                  # SpecKit artifacts
    └── 004-user-interface/
        ├── spec.md         # Feature specification
        ├── plan.md         # Implementation plan
        └── tasks.md        # Task breakdown
```

### Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Monorepo structure** | Simplifies deployment, single repo for full-stack |
| **No ORM** | Direct SQL for performance and control in time-constrained project |
| **shadcn/ui over component libraries** | Full ownership of components, no version lock-in |
| **Vite over CRA** | Faster builds, modern ESM-first approach |
| **Local state over Redux** | App complexity doesn't warrant global state management |
| **Express static serving** | Single deployment unit, no separate CDN needed for MVP |

---

## Technical Debt & Future Improvements

### Testing (High Priority)

| Gap | Impact | Remediation |
|-----|--------|-------------|
| **No frontend tests** | Regressions may go unnoticed | Add React Testing Library + Vitest |
| **No E2E tests** | User flows untested | Add Playwright or Cypress |
| **No API integration tests** | Contract changes may break clients | Add Supertest + Jest |
| **No load testing** | Unknown performance limits | Add k6 or Artillery |

### Infrastructure (Medium Priority)

| Gap | Impact | Remediation |
|-----|--------|-------------|
| **No Terraform/IaC** | Manual AWS setup, not reproducible | Convert deploy scripts to Terraform |
| **No CI/CD pipeline** | Manual deployments | Add GitHub Actions workflow |
| **HTTP only** | Not secure for production | Add ALB with ACM SSL certificate |
| **Single instance** | No high availability | Add Auto Scaling Group |
| **No error tracking** | Blind to runtime errors | Add Sentry for error monitoring and alerting |
| **No infrastructure monitoring** | Blind to system health | Add CloudWatch or DataDog |
| **No user behavior analytics** | No insight into UX issues | Add Hotjar for heatmaps and session recordings |

### Application (Lower Priority)

| Gap | Impact | Remediation |
|-----|--------|-------------|
| **No authentication** | Open access (acceptable for pilot) | Add JWT or session auth |
| **Search only on title** | Limited discoverability | Extend FTS to description + site |
| **No dark mode** | User preference not supported | Add theme toggle with Tailwind |
| **Dashboard separate from list** | Extra click to see overview | Show dashboard cards above table |
| **App title mismatch** | Shows "Espresso" not "Trial Issue Log" | Update Header component |

### Code Quality

| Gap | Impact | Remediation |
|-----|--------|-------------|
| **No ESLint in backend** | Inconsistent code style | Add ESLint + Prettier |
| **No pre-commit hooks** | Bad code can be committed | Add Husky + lint-staged |
| **Magic strings** | Hardcoded values scattered | Extract to constants/enums |

---

## Development Tools

This project was built using AI-assisted development tools that significantly accelerated implementation.

### Claude Code

[Claude Code](https://docs.anthropic.com/en/docs/claude-code) is Anthropic's official CLI tool for software engineering tasks. It served as the primary development interface for this project, providing:

### SpecKit

SpecKit is a specification-driven development workflow integrated into Claude Code. It was used extensively for Milestone 4 (UI implementation):
he SpecKit artifacts are preserved in `specs/` for reference.

### MCP Servers (Model Context Protocol)

MCP servers extend Claude Code's capabilities by providing specialized tools:

| MCP Server | Purpose | Used For |
|------------|---------|----------|
| **Context7** | Documentation lookup | Fetching up-to-date docs for React, Tailwind, shadcn/ui, Zod |
| **shadcn/ui** | Component scaffolding | Generating accessible UI components with correct imports and structure |
| **Claude in Chrome** | Browser automation | Testing deployed application, taking screenshots |

### Development Workflow

```mermaid
flowchart LR
    A[Requirements] --> B[/speckit.specify/]
    B --> C[spec.md]
    C --> D[/speckit.plan/]
    D --> E[plan.md + tasks.md]
    E --> F[/speckit.implement/]
    F --> G[Claude Code executes tasks]
    G --> H[Working Application]
    H --> I[Deploy to AWS]
```

This workflow enabled rapid iteration:
- **Specification**: 10 user stories, 47 functional requirements generated from brief input
- **Planning**: Architecture decisions documented before coding
- **Implementation**: 100 tasks executed with progress tracking
- **Deployment**: Automated via shell scripts with health checks

---

## Development Timeline

This project was built incrementally across four milestones:

1. **Milestone 1**: API foundation, health checks, database connectivity
2. **Milestone 2**: CRUD operations, validation, error handling
3. **Milestone 3**: Search, filtering, dashboard, CSV import
4. **Milestone 4**: React frontend with full CRUD UI

Each milestone was designed to be independently deployable and testable.
