# Implementation Plan: User Interface & Interactions

**Branch**: `004-user-interface` | **Date**: 2026-01-08 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-user-interface/spec.md`

## Summary

Build a React SPA frontend for the Trial Issue Log system that provides trial coordinators with an intuitive interface for managing clinical trial issues. The UI will consume the existing Node.js/Express backend API (Milestones 1-3) and deliver CRUD operations, search/filtering, dashboard analytics, and CSV import functionality using shadcn/ui components with Tailwind CSS styling.

## Technical Context

**Language/Version**: TypeScript 5.x (React 18.x with Vite 5.x)
**Primary Dependencies**: React 18, shadcn/ui, Tailwind CSS, react-hook-form, Zod, lucide-react
**Storage**: N/A (frontend consumes existing PostgreSQL via API)
**Testing**: Vitest + React Testing Library
**Target Platform**: Modern browsers (Chrome, Firefox, Safari, Edge - latest 2 versions)
**Project Type**: Web application (frontend addition to existing backend)
**Performance Goals**: Page load <2s, CRUD operations <1s, search/filter <500ms
**Constraints**: No authentication, single-page app, responsive design (mobile-first)
**Scale/Scope**: 2 users, 2-week pilot, <5K issues expected

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Deployment-First Validation | PASS | Frontend will be deployed to EC2 alongside backend |
| II. Local-First Testing | PASS | Vitest + RTL for local testing, manual browser testing |
| III. Cloud-Native Architecture | PASS | React SPA served as static files from Express backend |
| IV. Data Integrity Over Convenience | PASS | Frontend validates with Zod schemas matching API |
| V. Search & Filtering Reliability | PASS | Consumes backend FTS, no client-side search complexity |
| VI. Production-Grade Code Quality | PASS | TypeScript, separation of concerns, shadcn/ui components |
| VII. Time-Boxed Delivery | PASS | Using shadcn/ui accelerates UI development |

**Technology Stack Compliance**:
- ✅ React + Vite (per constitution)
- ✅ shadcn/ui (per constitution)
- ✅ Tailwind CSS (required by shadcn)
- ✅ react-hook-form + Zod (per constitution)
- ✅ lucide-react (per constitution)

## Project Structure

### Documentation (this feature)

```text
specs/004-user-interface/
├── plan.md              # This file
├── research.md          # Phase 0 output - technology decisions
├── data-model.md        # Phase 1 output - state management
├── quickstart.md        # Phase 1 output - dev setup guide
├── contracts/           # Phase 1 output - API client types
│   └── api-client.ts    # TypeScript API client interface
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
frontend/
├── index.html           # Vite entry point
├── package.json         # Frontend dependencies
├── vite.config.ts       # Vite configuration
├── tailwind.config.js   # Tailwind configuration
├── tsconfig.json        # TypeScript configuration
├── components.json      # shadcn/ui configuration
├── postcss.config.js    # PostCSS for Tailwind
├── src/
│   ├── main.tsx         # React entry point
│   ├── App.tsx          # Root component
│   ├── index.css        # Global styles + Tailwind
│   ├── components/
│   │   ├── ui/          # shadcn/ui components (copied in)
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── form.tsx
│   │   │   ├── input.tsx
│   │   │   ├── select.tsx
│   │   │   ├── table.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── alert-dialog.tsx
│   │   │   ├── pagination.tsx
│   │   │   └── toast.tsx
│   │   ├── Header.tsx
│   │   ├── Dashboard.tsx
│   │   ├── IssueTable.tsx
│   │   ├── IssueForm.tsx
│   │   ├── IssueFormDialog.tsx
│   │   ├── DeleteConfirmDialog.tsx
│   │   ├── CSVImportButton.tsx
│   │   ├── SearchInput.tsx
│   │   ├── FilterDropdowns.tsx
│   │   └── EmptyState.tsx
│   ├── lib/
│   │   ├── utils.ts     # cn() helper for tailwind-merge
│   │   ├── api.ts       # API client functions
│   │   └── schemas.ts   # Zod validation schemas
│   ├── hooks/
│   │   ├── useIssues.ts       # Issue list state + fetching
│   │   ├── useDashboard.ts    # Dashboard counts
│   │   └── useDebounce.ts     # Search debounce hook
│   └── types/
│       └── issue.ts     # TypeScript types
└── tests/
    ├── components/      # Component tests
    └── integration/     # Integration tests

server/
├── (existing backend code - no changes needed)
└── public/              # NEW: Built frontend assets served here
```

**Structure Decision**: Frontend in separate `frontend/` directory for clean separation. Built assets copied to `server/public/` for production serving. Express backend configured to serve static files from `public/` directory.

## Complexity Tracking

No violations requiring justification. Architecture follows constitution guidelines:
- Single frontend project (no monorepo complexity)
- Standard shadcn/ui patterns (no custom component library)
- Direct API calls (no GraphQL, no state management library beyond React hooks)
