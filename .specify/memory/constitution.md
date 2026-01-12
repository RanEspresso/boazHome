<!--
Sync Impact Report:
===================
Version change: 1.1.0 → 1.2.0
Modified principles:
  - Principle V: Clarified search scope (title only per assignment, description as future enhancement)
  - Principle VII: Corrected time-box interpretation (3-5 hours development, 2 weeks service life)
Added sections:
  - Mandatory Deliverables (NEW - README.md specifications, issues.csv, db schema, project structure)
Removed sections: N/A
Templates requiring updates:
  ✅ plan-template.md: No changes required - deliverables section informational
  ✅ spec-template.md: No changes required - README.md is project-level, not feature-level
  ✅ tasks-template.md: Should add README.md and issues.csv tasks to final phase
Follow-up TODOs:
  - Update SPECKIT_PROJECT_OVERVIEW.md Milestone 3 to reflect title-only search (align with assignment)
Rationale for MINOR version bump: Added new mandatory deliverables section and clarified existing principles (Principle V search scope, Principle VII time-box). Material expansion of governance without breaking changes to existing principles.
-->

# Trial Issue Log Constitution

## Core Principles

### I. Deployment-First Validation

Every major milestone MUST include AWS deployment validation where viable.

- AWS smoke tests validate infrastructure setup, not comprehensive feature testing
- Deployment issues MUST be resolved immediately before proceeding with new features
- Never defer deployment testing until end of project

**Rationale**: Discovering deployment issues late causes project delays and emergency rework. Early validation ensures infrastructure decisions are tested under real conditions.

### II. Local-First Testing

Primary testing venue is local environment (PostgreSQL in Docker or local install).

- Unit tests, integration tests, and feature validation run locally
- AWS testing is exclusively for deployment health verification
- No extensive logging, monitoring, or observability infrastructure required for pilot scope (2 users, 2 weeks)
- Manual testing by 2 testers sufficient for UAT

**Rationale**: Local testing provides fast feedback loops and reduces cloud costs. AWS testing validates deployment, not features.

### III. Cloud-Native Architecture with Pragmatic Choices

Use AWS managed services to avoid DevOps overhead within 2-week timeline.

- All data MUST persist in RDS PostgreSQL (no file-based storage)
- Infrastructure-as-Code (Terraform/CloudFormation) is nice-to-have (Phase 2 if time permits)
- CI/CD (GitHub Actions) is nice-to-have (Phase 2 if time permits)
- Account deletion after 2 weeks removes free tier pressure; prioritize clean implementation over cost optimization

**Rationale**: Managed services reduce operational burden. Time-boxing forces pragmatic technology choices that deliver working software.

### IV. Data Integrity Over Convenience

Data consistency is non-negotiable.

- No soft deletes without explicit audit trail
- Foreign key constraints MUST be enforced at database level
- Input validation required on both API (request) and database (schema) layers
- Concurrent writes MUST NOT produce data loss (use optimistic or pessimistic locking)

**Rationale**: Data corruption is unacceptable. Integrity constraints prevent subtle bugs that are expensive to fix later.

### V. Search & Filtering Reliability

Full-text search uses database-native capabilities (PostgreSQL FTS with GIN indexes).

- **Search Scope**: Text search on `title` field (per assignment specification)
- **Future Enhancement**: Search can extend to `description` field for production scaling
- No external dependencies for core search functionality (no Elasticsearch)
- Search MUST handle exact matches, partial word matches, and phrase queries
- Filter combinations MUST NOT produce Cartesian product queries (use proper indexing strategy)

**Rationale**: External search services add complexity and operational overhead. PostgreSQL FTS is sufficient for pilot scale and keeps architecture simple. Title-only search meets assignment requirements while database design supports future expansion to description field.

### VI. Production-Grade Code Quality

Code demonstrates staff engineer-level decision-making.

- Code is readable first; cleverness is secondary
- Separation of concerns: routes, validation, database access, and business logic are distinct layers
- Error handling MUST return structured error responses with meaningful messages
- All user-facing strings are consistently formatted
- Every architectural decision should answer "Why this architecture?" not just "Does it work?"

**Rationale**: This project demonstrates engineering capability. Clean architecture and thoughtful decisions matter more than production hardening for a 2-week pilot.

### VII. Time-Boxed Delivery (3-5 Hours Development, 2 Weeks Service Life)

Development window is 3-5 hours of focused work; deployed service runs for 2 weeks before AWS account deletion.

- **Development Time**: 3-5 hours (not including learning time) to deliver working end-to-end system
- **Service Lifetime**: 2 weeks from initial deployment until AWS account deletion
- Phased completion ensures working increments at each milestone
- Scope trade-offs MUST be explicitly documented with rationale
- "Nice-to-have" features (IaC, CI/CD, extensive monitoring) deferred if core features incomplete
- Account deletion deadline is hard stop; no extension negotiations
- Development time constraint forces ruthless prioritization: working MVP over comprehensive features

**Rationale**: Tight development window (3-5 hours) tests ability to make pragmatic decisions and deliver working software quickly. Two-week service life removes long-term operational concerns, allowing focus on clean implementation over production hardening.

## Architectural Constraints

### Technology Stack (Fixed by Project Scope)

| Layer | Choice | Constraint |
|-------|--------|-----------|
| **Backend Runtime** | Node.js LTS | Required by Espresso assignment |
| **Backend Framework** | Express.js | Minimal overhead, largest middleware ecosystem |
| **Database** | RDS PostgreSQL | AWS-managed, cloud-native, FTS support |
| **Frontend Framework** | React + Vite | SPA with client-side routing; simple deployment |
| **Component Library** | shadcn/ui | Pre-built accessible components on Radix UI |
| **Styling** | Tailwind CSS | Utility-first CSS framework (required by shadcn) |
| **Form Handling** | react-hook-form + Zod | Type-safe form validation |
| **Icons** | lucide-react | SVG icon library (integrates with shadcn) |
| **Deployment** | EC2 + RDS (AWS) | AWS only; no other cloud providers |
| **IaC** (nice-to-have) | Terraform or bash scripts | Terraform if time permits; bash scripts if not |
| **CI/CD** (nice-to-have) | GitHub Actions | Optional; implement if time permits |

### Scope Boundaries

**In Scope**:
- CRUD operations for clinical trial issues
- Full-text search with categorical filtering
- Issue aggregations and dashboard analytics
- CSV import for bulk data loading
- Working AWS deployment with public URL

**Nice-to-Have** (Phase 2 if time permits):
- Infrastructure-as-Code (Terraform/CloudFormation)
- GitHub Actions CI/CD pipeline
- Application-level monitoring and logging

**Out of Scope**:
- Multi-user authentication and authorization (optional nice-to-have: lightweight auth stub with single hardcoded user)
- Real-time collaboration features
- Production-scale performance optimization
- Historical audit trails
- Role-based access control

### Mandatory Deliverables

**GitHub Repository MUST Include**:

1. **README.md** (comprehensive project documentation):
   - **Setup Instructions**: How to install dependencies and configure environment locally
   - **Run Instructions**: Commands to start the application locally (database + backend + frontend)
   - **Deploy Instructions**: Step-by-step guide to deploy to AWS free tier (EC2 + RDS setup)
   - **API Endpoint Examples**: Sample requests/responses for each API endpoint with curl or equivalent
   - **Architectural Trade-offs**: Explanation of technology choices (framework, database, frontend) for:
     - Home assignment context (3-5 hour constraint)
     - Production scaling context (if growing to full product)
   - **What Was Completed**: Summary of delivered features vs. nice-to-haves deferred
   - **Known Limitations**: Documented constraints and future improvements

2. **issues.csv** (sample data file):
   - CSV file with headers matching issue schema: `title,description,site,severity,status,createdAt`
   - Minimum 4 sample issues demonstrating:
     - All severity levels (minor, major, critical)
     - All status values (open, in_progress, resolved)
     - Multiple sites (e.g., Site-101, Site-202, Site-303)
   - Format matching assignment specification exactly

3. **Database Schema Documentation**:
   - Option A: `db/` folder with schema definitions, table descriptions, and migration scripts
   - Option B: Database schema section in README.md with table definitions and relationships
   - MUST include: field types, constraints (NOT NULL, UNIQUE, etc.), indexes, enum values

4. **Project Structure**:
   - **Primary Option**: `server/` (or root) for Node.js backend code + `frontend/` for UI code
   - **Alternative Option**: `backend/` and `frontend/` directories (both acceptable)
   - Structure MUST be documented in README.md with rationale

5. **Working AWS URL** (best-case scenario):
   - Public EC2 URL accessible from browser
   - Demonstrates end-to-end deployment capability
   - If deployment incomplete, README.md MUST explain blockers and partial progress

**Rationale**: Clear documentation enables reviewers to evaluate architecture decisions, run the system locally, and understand deployment approach. Sample data (issues.csv) provides immediate testability. Explicit trade-off explanations demonstrate engineering judgment under time constraints.

## Testing Strategy

### Local Testing (Primary Validation)

All feature testing MUST occur locally before AWS deployment:

- **Unit tests**: API endpoints, validation logic, database queries (Jest, Supertest)
- **Integration tests**: Full request/response cycle with local PostgreSQL
- **Component tests**: shadcn components and custom components in isolation (React Testing Library)
- **Form validation tests**: Zod schema validation, react-hook-form integration
- **Manual testing**: Browser testing before AWS deployment

### AWS Deployment Testing (Infrastructure Validation Only)

AWS testing validates deployment health, not features:

- **Smoke tests**: Verify infrastructure is operational
- **Connectivity tests**: EC2 ↔ RDS communication confirmed
- **Basic functionality**: Create issue via UI → Read from database
- **No monitoring/alerting**: Not needed for 2-week pilot with 2 users
- **Tester acceptance**: 2 users exercise system, report blockers

### Testing Exclusions

Not required for 2-week pilot scope:

- No load testing (system not designed for scale)
- No security scanning (internal pilot only, account deleted after 2 weeks)
- No production monitoring (not needed for demonstration purposes)

## Development Tools & Resources

### Context7 MCP Server Usage

Context7 Model Context Protocol (MCP) server provides up-to-date library documentation and code examples.

**When to Use Context7**:
- Searching for library-specific implementation patterns (React, Express.js, PostgreSQL, shadcn/ui)
- Finding current API references and code snippets from official documentation
- Resolving version-specific syntax questions
- Understanding best practices for integrated libraries

**Best Practices**:
- Use Context7 for targeted queries about specific libraries (e.g., "How to implement PostgreSQL full-text search with GIN indexes")
- Prefer Context7 for React hooks, Express.js middleware, and database-specific patterns
- Cross-reference Context7 results with local testing to validate examples work in project context
- Limit queries to 3 calls per question to avoid context overhead

**Library IDs for This Project**:
- shadcn/ui: `/websites/ui_shadcn` (1043 code snippets, High reputation)
- React: Use Context7 to resolve library ID when needed
- PostgreSQL: Use Context7 to resolve library ID when needed
- Express.js: Use Context7 to resolve library ID when needed

**Not Suitable For**:
- Project-specific architectural decisions (use constitution principles instead)
- Local codebase exploration (use codebase search tools)
- General programming concepts (use existing knowledge)

**Rationale**: Context7 prevents outdated or hallucinated API usage by providing version-specific documentation directly from authoritative sources. This reduces debugging time and ensures alignment with current library best practices.

### shadcn/ui Component Guidelines

shadcn/ui is the designated component library, built on Radix UI primitives with Tailwind CSS.

**Component Philosophy**:
- Components are copied into the project (`components/ui/`) and owned by the project
- Customize freely to match project needs (not external dependencies to version-manage)
- Built on accessible Radix UI primitives (WCAG compliance by default)
- Composed using Tailwind CSS utility classes for styling

**Required Configuration**:
- `components.json` MUST exist at project root defining:
  - Style: `"default"`
  - Tailwind config path: `"tailwind.config.js"` or `"tailwind.config.ts"`
  - CSS file: Typically `"src/app/globals.css"` or equivalent
  - Base color: `"slate"`, `"zinc"`, or `"neutral"` (pick one, document in plan)
  - CSS variables: `true` (enables theme customization via CSS variables)
  - Component alias: `"@/components"` or `"~/components"` (must match tsconfig paths)
  - Utils alias: `"@/lib/utils"` or `"~/lib/utils"` (must match tsconfig paths)

**Component Usage Standards**:
- Use shadcn CLI to add components: `npx shadcn-ui@latest add [component-name]`
- Core components for this project (from Milestone 4 spec):
  - **Table**: Issue list display with sorting
  - **Form**: Issue create/edit forms with validation
  - **Dialog**: Modal dialogs for create/edit operations
  - **Input**: Text input fields (search box, form fields)
  - **Select**: Dropdown filters (status, severity)
  - **Card**: Dashboard metric display
  - **Button**: Action buttons throughout UI
  - **Pagination**: Issue list pagination controls
- Import components from `@/components/ui/[component-name]`
- Customize component variants in component files directly (not via props)
- Use lucide-react icons for consistent iconography (Plus, Edit, Trash2, CheckCircle, etc.)

**Validation Integration**:
- Combine shadcn Form component with react-hook-form + Zod
- Define Zod schemas for form validation
- Share validation schemas between client (shadcn Form) and server (Express.js API)
- Form component handles error display automatically

**Theming via CSS Variables**:
- Theme colors defined in `globals.css` using CSS variables
- Modify HSL values in `:root` and `.dark` selectors to customize theme
- Components automatically consume CSS variables (no component changes needed)
- Base color choice affects default palette (slate, zinc, neutral available)

**Component Composition Pattern**:
```
IssueList (page component)
├── Table (shadcn component)
│   └── TableRow actions → Dialog
├── Dialog (shadcn component)
│   └── IssueForm (custom component)
│       └── Form (shadcn component)
│           ├── Input (shadcn component)
│           └── Select (shadcn component)
└── Pagination (shadcn component)
```

**Documentation Access**:
- Use Context7 MCP (`/websites/ui_shadcn`) for:
  - Component API references
  - Composition examples
  - Theming guidance
  - Accessibility features
- Local component source code in `components/ui/` for customization

**Rationale**: shadcn/ui provides production-ready accessible components with full ownership and customization freedom. CSS variable theming enables rapid visual iteration without component rewrites. Radix UI primitives ensure WCAG compliance without extra effort.

## Governance

### Amendment Process

1. All amendments MUST be documented with rationale
2. Constitution version MUST increment according to semantic versioning:
   - **MAJOR**: Backward incompatible governance/principle removals or redefinitions
   - **MINOR**: New principle/section added or materially expanded guidance
   - **PATCH**: Clarifications, wording, typo fixes, non-semantic refinements
3. All dependent templates MUST be updated to maintain consistency
4. Amendment date recorded in Last Amended field

### Compliance Verification

- All pull requests and code reviews MUST verify compliance with Core Principles
- Any complexity additions MUST be justified against simpler alternatives
- Violations requiring justification MUST be documented in implementation plan Complexity Tracking section

### Versioning Policy

Constitution uses semantic versioning (MAJOR.MINOR.PATCH) to track evolution:

- Breaking changes to principles require MAJOR version bump
- New principles or expanded guidance require MINOR version bump
- Clarifications and corrections require PATCH version bump

### Review and Validation

- Constitution supersedes all other development practices and conventions
- Prior to each milestone, implementation plans MUST pass Constitution Check gates
- After Phase 1 design, plans MUST be re-checked against constitution requirements

**Version**: 1.2.0 | **Ratified**: 2026-01-07 | **Last Amended**: 2026-01-07
