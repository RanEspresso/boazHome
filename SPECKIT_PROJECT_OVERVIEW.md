# Trial Issue Log: Spec Kit Project Overview

## Project Summary

**Trial Issue Log** is a functional prototype clinical trial issue tracking system that demonstrates full-stack development with cloud deployment. The system enables trial coordinators to discover, document, and resolve compliance and operational issues during site visits. The system captures issue context (site location, severity level, status lifecycle), provides intelligent search and filtering capabilities, and delivers real-time visibility through dashboard analytics.

**Project Timeline:** 2 weeks (pilot), then AWS account deleted  
**User Base:** 2 testers post-deployment, no production users  
**Implementation Goal:** Complete working system from code to deployed AWS URL  
**Code Quality Target:** Staff engineer-level architecture and decision-making (not production hardening)

**Scope Boundaries:**
- ✅ In scope: CRUD operations, full-text search, categorical filtering, issue aggregations, CSV import, working AWS deployment
- ✅ Nice-to-have: Terraform/CloudFormation IaC, GitHub Actions CI/CD, monitoring/logging
- ❌ Out of scope: Multi-user authentication, real-time collaboration, scaling to production scale, historical audit trails, role-based access control

---

## Constitution

### Core Principles (Non-Negotiable)

**1. Deployment-First Validation**
- Deploy to AWS and test after each major milestone (where viable)
- AWS smoke tests validate infrastructure setup, not comprehensive feature testing
- Don't wait until end of project to discover deployment issues
- If deployment fails, fix immediately before proceeding

**2. Local-First Testing**
- Unit tests, integration tests, and feature validation run locally (PostgreSQL in Docker or local install)
- Local testing is primary venue; AWS testing is for deployment health only
- No extensive logging, monitoring, or observability infrastructure needed (2 users, 2 weeks)
- Manual testing by 2 testers sufficient for UAT

**3. Cloud-Native Architecture with Pragmatic Choices**
- Use AWS managed services (RDS) to avoid DevOps overhead on 2-week timeline
- All data persists in RDS PostgreSQL (not file-based)
- Infrastructure-as-Code nice-to-have: Terraform/CloudFormation if time permits (Phase 2)
- CI/CD nice-to-have: GitHub Actions if time permits (Phase 2)
- Account deletion after 2 weeks removes free tier pressure; focus on clean implementation, not cost optimization

**4. Data Integrity Over Convenience**
- No soft deletes without explicit audit trail
- Foreign key constraints enforced at database level
- Input validation on both API (request) and database (schema) layers
- Concurrent writes must not produce data loss (optimistic or pessimistic locking)

**5. Search & Filtering Reliability**
- Full-text search uses database-native capabilities (PostgreSQL FTS with GIN indexes)
- No external dependencies for core search functionality (i.e., no Elasticsearch)
- Search must handle exact matches, partial word matches, and phrase queries
- Filter combinations must not produce Cartesian product queries (use proper indexing strategy)

**6. Production-Grade Code Quality**
- Code is readable first; cleverness is secondary
- Separation of concerns: routes, validation, database access, business logic are distinct
- Error handling returns structured error responses with meaningful messages
- All user-facing strings are consistently formatted
- Demonstrates staff engineer decision-making: "Why this architecture?" not just "Does it work?"

**7. Time-Boxed Delivery (2 Weeks)**
- Phased completion ensures working increments at each phase
- Scope trade-offs explicitly documented with rationale
- "Nice-to-have" features (IaC, CI/CD, extensive monitoring) deferred if core features incomplete
- Account deletion deadline is hard stop; no extension negotiations

---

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

### Resource Planning for 2-Week Pilot

```
AWS Pilot Budget: $0-50 (account deleted after 2 weeks)
├── EC2 t2.micro: ~720 hours (dedicated to this project)
├── RDS db.t3.micro: ~720 hours (dedicated to this project)
├── EBS storage: 8 GB
├── RDS storage: 20 GB (gp2)
├── RDS backups: 20 GB (automatic)
└── Data transfer: <5 GB

Note: Free tier compliance is nice-to-have, not hard constraint
- If t2.small or t3.small needed for development, use it
- If gp3 storage improves iteration speed, use it
- If ElastiCache needed, add it
- Account deletion removes ongoing cost concern
- Focus: Feature completion in 2 weeks > Long-term free tier compliance
```

### Scaling Considerations (Documented, Not Implemented)

**This project will NOT scale.** However, architecture should be designed such that:

```
Current Architecture (2-week pilot)
├── 2 concurrent users on AWS
├── Expected data: <5K issues
├── RDS db.t3.micro sufficient
└── Zero monitoring/alerting needed

If this WERE to scale (reference only):
├── Scaling ceiling: ~5M issues on db.t3.micro
├── Bottleneck #1: Full-text search on 1M+ issues
│   └─ Fix: Partitioning by date, materialized views for aggregations
├── Bottleneck #2: Single RDS instance write bottleneck
│   └─ Fix: Multi-AZ, read replicas, or migration to Aurora
├── Bottleneck #3: EC2 t2.micro can't handle 100+ req/sec
│   └─ Fix: Auto-scaling group + load balancer
├── Bottleneck #4: Unoptimized React SPA on slow networks
│   └─ Fix: CDN, code splitting, server-side rendering
└── Post-scaling cost: ~$500-1000/month for production-grade HA

Decision: Don't implement these. Document the path.
```

---

## High-Level Specifications (Milestone Overview)

**Note:** Each spec must be accompanied by Mermaid diagrams showing:
- Architecture/deployment topology
- Data flow
- Component hierarchy (for UI specs)
- Database entity relationships
- Sequence diagrams (for complex operations)
- State machines (for status/severity enums)

---

### Milestone 1: API Foundation & Data Connectivity
**Goal:** Establish working connection between Node.js backend and RDS PostgreSQL; prove infrastructure is operational.  
**Deployment Testing:** YES (if RDS instance can be provisioned safely)

**What Gets Built (NOT How):**
- Health check endpoint that connects to database and returns readiness status
- Database connection pool configured for RDS
- Basic error handling that distinguishes database errors from application errors
- Environment-based configuration (connection strings from .env)
- Local testing: Integration test that health check succeeds

**Success Criteria:**
- Backend starts successfully locally
- Health check returns 200 with database status
- No connection string leaks in logs or error messages
- Connection pooling prevents resource exhaustion
- (AWS) Health check works against live RDS instance

**Mermaid Diagrams:**
- Architecture diagram (Node → RDS connection)
- Database connectivity flow
- Health check sequence diagram

---

### Milestone 2: Core Issue Data Operations
**Goal:** Implement complete CRUD lifecycle for issues with data validation and consistency.  
**Deployment Testing:** YES (test against AWS RDS)

**What Gets Built (NOT How):**
- Create issue: Accept title, description, site, severity, status; validate required fields
- Read issue: Retrieve single issue by ID
- Read issues list: Retrieve paginated list of all issues with sorting by creation date
- Update issue: Modify any field; prevent invalid status/severity transitions
- Delete issue: Remove issue permanently (no soft delete)
- Automatic timestamps: `created_at` and `updated_at` managed by database
- Local testing: Unit tests for CRUD endpoints + integration tests with local database

**Success Criteria:**
- All operations return consistent JSON structure
- Validation rejects malformed input with clear error messages
- Concurrent writes don't produce data corruption
- Pagination works correctly (no off-by-one errors on boundaries)
- Database schema enforces enum constraints (severity, status)
- (AWS) All CRUD operations work against live RDS
- (AWS) Data persists correctly (CREATE → READ confirms values)

**Mermaid Diagrams:**
- Database schema (entity-relationship diagram)
- CRUD operation flow (request → validation → storage → response)
- Status/severity state machine
- API response schema diagram

---

### Milestone 3: Search, Filtering & Analytics
**Goal:** Enable users to find issues through natural language search and categorical filtering; provide aggregate insights.  
**Deployment Testing:** YES (test search performance on AWS RDS)

**What Gets Built (NOT How):**
- Full-text search: Find issues by searching title (per assignment specification)
- Status filter: Return only issues matching selected status (open, in_progress, resolved)
- Severity filter: Return only issues matching selected severity (minor, major, critical)
- Combined filters: Apply multiple filters simultaneously (e.g., "critical AND open")
- Dashboard aggregations: Count issues grouped by status; count issues grouped by severity
- CSV import: Accept CSV file with headers matching issue schema; bulk insert into database
- CSV import validation: Reject malformed rows with error summary
- Local testing: Unit tests for search logic + integration tests with seeded database

**Success Criteria:**
- Search finds issues containing partial words ("consent" matches "consent form")
- Filters combine without creating Cartesian products (efficient queries)
- Dashboard counts update immediately after create/update/delete
- CSV import validates all rows before inserting any (all-or-nothing)
- Search excludes deleted issues automatically
- (AWS) Search performance acceptable on live data (<500ms)
- (AWS) CSV import works end-to-end (file upload → database)

**Mermaid Diagrams:**
- Full-text search architecture (FTS index, trigram, query plan)
- Filter combination logic (AND/OR, index usage)
- CSV import flow (validation → parsing → bulk insert)
- Dashboard aggregation query (GROUP BY diagram)

---

### Milestone 4: User Interface & Interactions
**Goal:** Provide intuitive web interface for all issue operations with responsive design using shadcn/ui components.  
**Deployment Testing:** OPTIONAL (UI testing primarily local; AWS test: Does app load at public URL?)

**What Gets Built (NOT How):**
- Issue list: shadcn Table component with sorting and inline actions
- Create issue form: shadcn Form + Dialog with Zod validation
- Edit issue form: shadcn Form in dialog modal
- Search box: shadcn Input with real-time debouncing
- Filter dropdowns: shadcn Select components (status, severity)
- Dashboard section: shadcn Card components displaying counts by status and severity
- CSV import: shadcn Button + file input with upload feedback
- Pagination: shadcn Pagination component for issue list
- Action buttons: lucide-react icons (Plus, Edit, Trash2, CheckCircle)
- Responsive layout: Tailwind CSS utility classes (mobile-first)
- No manual page refreshes: All operations via API calls (AJAX)
- Local testing: Component tests (React Testing Library) + integration tests + manual browser testing

**Success Criteria:**
- All shadcn components render without errors
- Form validation matches API validation (Zod schema enforced client + server)
- Search results update as user types (debounced)
- Filters apply instantly via API calls
- Mobile-friendly layout (responsive with Tailwind)
- Error messages display clearly using shadcn's error handling
- Icons render consistently (lucide-react)
- (AWS) App loads at public URL
- (AWS) Basic smoke test: Can create issue from UI

**Mermaid Diagrams:**
- React component hierarchy (showing shadcn component composition)
- shadcn component usage pattern (Form, Table, Dialog, Input, Select, Card, Button, Pagination)
- Form validation flow (react-hook-form + Zod schema)
- API call sequence (create → form submit → API call → list update)
- Responsive breakpoints (Tailwind breakpoint usage)

---

### Milestone 5: AWS Deployment & Operations
**Goal:** Deploy complete working system to AWS with public URL; document deployment process for reproducibility.  
**Deployment Testing:** YES (end-to-end: 2 testers exercise full system)

**What Gets Built (NOT How):**
- RDS PostgreSQL instance: Properly configured with security groups
- Security groups: Restrict traffic appropriately (EC2 ↔ RDS, internet ↔ EC2)
- EC2 instance: With Node.js and application code deployed
- Process manager: Ensure application restarts on failure and system reboot
- Environment configuration: Database connection string, port configuration via .env
- Static asset serving: Frontend React build served by backend
- Deployment documentation: Step-by-step guide for engineer unfamiliar with AWS
- Optional: Terraform/CloudFormation for infrastructure-as-code (if time permits)
- Optional: GitHub Actions CI/CD (if time permits)
- Local testing: All unit + integration tests pass before AWS push

**Success Criteria:**
- Application accessible via public EC2 URL
- All CRUD operations work against live RDS database
- Database data persists after EC2 restart
- Deployment steps are documented and repeatable
- No hardcoded secrets in repository or code
- 2 testers can exercise system without assistance
- No critical bugs block basic functionality

**Mermaid Diagrams:**
- Full deployment architecture (EC2 → RDS, security groups, ports)
- Deployment pipeline (local → AWS)
- Infrastructure-as-code structure (if Terraform used)
- CI/CD pipeline (if GitHub Actions used)

---

## Testing Strategy

### Local Testing (Primary)
- **Unit tests:** API endpoints, validation logic, database queries
- **Integration tests:** Full request/response cycle with local PostgreSQL
- **Component tests:** shadcn components + custom components in isolation (React Testing Library)
- **Form validation tests:** Zod schema validation, react-hook-form integration
- **Manual testing:** Browser testing before AWS deployment
- **Tools:** Jest, Supertest, React Testing Library, Zod

### AWS Deployment Testing (Validation Only)
- **Smoke tests:** Verify infrastructure is operational
- **Connectivity tests:** EC2 ↔ RDS communication confirmed
- **Basic functionality:** Create issue via UI → Read from database
- **No monitoring/alerting:** Not needed for 2-week pilot
- **Tester acceptance:** 2 users exercise system, report blockers

### No Extended QA
- No load testing (not scaling)
- No security scanning (internal pilot only, account deleted)
- No production monitoring (not needed for 2-week demo)

---

---

## Project Phases

### Phase 1: Core System (Week 1)
- Milestones 1-4: API, CRUD, Search, UI
- Goal: Working system locally and on AWS by end of week 1
- Testing: Local unit/integration tests + AWS smoke tests
- Output: GitHub repo with working code, deployed to AWS

### Phase 2: Optional Improvements (Week 2, if time permits)
- Infrastructure-as-Code: Terraform or CloudFormation for reproducible deployments
- CI/CD: GitHub Actions for automated testing and deployment
- Enhanced logging: Application-level logging for debugging on AWS
- Performance: Database query optimization if issues arise during tester validation

### Phase 3: Tester Validation & Bug Fixes (Week 2)
- 2 testers exercise system
- Document bugs and feature requests (won't implement post-pilot)
- Fix critical blockers only
- Account deleted at end of week 2

---

## Project Trade-offs & Decisions

### Explicit Trade-offs (Documented Decisions)

| Trade-off | Choice | Reason |
|-----------|--------|--------|
| **RDS PostgreSQL vs SQLite** | RDS PostgreSQL | Cloud-native, managed service, avoids DevOps, demonstrates AWS knowledge |
| **Self-hosted vs Managed Database** | RDS managed | Automatic backups, no patching burden, reduced operational overhead |
| **Full-text search: Native vs Elasticsearch** | PostgreSQL FTS + GIN index | Built-in, no external service to manage, sufficient for 2-week pilot |
| **Frontend: SPA vs Server-Rendered** | React SPA | Static file hosting simpler; client-side routing faster iteration |
| **UI Components: Custom vs shadcn/ui** | shadcn/ui + Tailwind | Pre-built accessible components + Tailwind CSS utility framework saves development time |
| **Form Validation: Custom vs react-hook-form + Zod** | react-hook-form + Zod | Type-safe validation, consistent client/server rules, cleaner form code |
| **Authentication: Implemented vs None** | No auth (demo only) | Out of scope for MVP; 2 users, internal pilot |
| **Database backup strategy: Automated vs Manual** | RDS automated backups | Included with RDS; no additional operational work needed |
| **IaC: Terraform vs Bash Scripts** | Start with bash; Terraform if time | Faster initial setup with bash; IaC is nice-to-have |
| **Monitoring: CloudWatch vs None** | Application logs only | 2 users, 2 weeks; no need for extensive APM infrastructure |
| **CI/CD: GitHub Actions vs Manual Deploy** | Start manual; Actions if time | Faster to get working without Actions; CI/CD is nice-to-have |

### Known Limitations (Accepted for 2-Week Pilot)

- **No multi-user support:** System assumes single active user; no row-level locking or user attribution
- **No audit trail:** Deleted issues cannot be recovered; `updated_at` tracks time but not who/why changed it
- **No real-time updates:** Tester must refresh to see other tester's changes (no WebSockets)
- **Search ranking not tuned:** All results ranked equally; no relevance scoring based on field importance
- **No advanced analytics:** Dashboard shows only counts; no trends, forecasting, or custom reports
- **Limited error recovery:** Failed CSV import shows errors but doesn't indicate which rows to fix or retry
- **No monitoring/alerting:** No CloudWatch dashboards, alarms, or structured logging (sufficient for manual testing)
- **Horizontal scaling not implemented:** Architecture documented, but not deployed (RDS t3.micro sufficient for 2 users)

---

## Success Metrics & Acceptance Criteria

### Phase 1 Functional Acceptance (End of Week 1)

- [X] Health check endpoint returns 200 and database status ✅ **Milestone 1 Complete**
- [X] Create issue: API accepts all required fields, stores in database, returns created record ✅ **Milestone 2 Complete**
- [X] Read issue: API retrieves issue by ID with all fields intact ✅ **Milestone 2 Complete**
- [X] Update issue: API modifies issue, updates `updated_at` timestamp ✅ **Milestone 2 Complete**
- [X] Delete issue: API removes issue; subsequent reads return 404 ✅ **Milestone 2 Complete**
- [X] List issues: Returns paginated results with default sort by created_at DESC ✅ **Milestone 2 Complete**
- [ ] Search works: Finds issues by title substring
- [ ] Filters work: Status and severity filters produce correct subsets
- [ ] Combined filters work: Status AND severity filters apply together
- [ ] Dashboard shows: Accurate counts by status and by severity
- [ ] CSV import: Bulk inserts rows; validates before inserting
- [ ] React UI: Renders all CRUD forms and displays issue list
- [ ] No page refreshes: All operations work via API calls (AJAX)
- [X] AWS deployment successful: EC2 and RDS running, application accessible via public URL ✅ **Deployed at 3.91.69.125:3000**

### Phase 2 Nice-to-Have (If Time Permits)

- [ ] Infrastructure-as-Code: Terraform/CloudFormation scripts for reproducible deployment
- [ ] CI/CD: GitHub Actions for automated testing and deployment
- [ ] Enhanced logging: Application logs structured and searchable
- [ ] Database optimization: Slow queries identified and optimized

### Phase 3 Tester Validation (Week 2)

- [ ] 2 testers can independently create, read, update, delete issues
- [ ] Search and filters work as expected during manual testing
- [ ] CSV import successfully loads sample data
- [ ] No critical bugs block basic workflow
- [ ] UI is intuitive without training or documentation
- [ ] System remains stable over 2-week pilot period

---

## Next Steps for Spec Kit Refinement

Spec Kit should decompose each milestone into detailed **Specs** that define:

### Required for Each Spec
1. **API contracts** (request/response schemas for each endpoint)
   - Mermaid: Diagram request/response structure
2. **Database schema** (table definitions, constraints, indexes, FTS setup)
   - Mermaid: Entity-relationship diagram
3. **Component hierarchy** (React component tree and prop structures)
   - Mermaid: Component tree diagram
4. **Data flow** (how data moves through the system)
   - Mermaid: Sequence diagram for key operations
5. **Error handling** (specific error codes and messages for each failure scenario)
6. **Validation rules** (field constraints, allowed values, transformations)

### Required for Each Plan
- Technology choices specific to that spec
- Library selections (validation, HTTP clients, database drivers)
- Code organization (file structure, module boundaries)
- Mermaid diagrams showing architecture/flow specific to that spec

### Required for Each Task
- 1-2 hour implementation chunks that AI agents execute independently
- Clear success criteria that don't require subjective judgment
- Testing instructions (local unit tests, integration tests, AWS smoke tests)

---

## Mermaid Diagram Checklist

Each spec should include diagrams for:

- [ ] Architecture/deployment topology
- [ ] Database entity-relationship diagram
- [ ] Component hierarchy (for UI, showing shadcn components used)
- [ ] Data flow/sequence diagrams
- [ ] State machines (for status/severity lifecycle)
- [ ] API request/response structure
- [ ] Deployment pipeline (if infrastructure-related)
- [ ] shadcn component composition pattern (for UI specs)
- [ ] Form validation flow (react-hook-form + Zod schema)

**Example for Milestone 1:**
```mermaid
graph LR
  A[Node.js Backend] -->|Connection Pool| B[RDS PostgreSQL]
  A -->|Health Check| C[/health endpoint]
  C -->|Query| B
  B -->|Status| C
  C -->|200 OK| A
```

**Example for Milestone 4 (shadcn components):**
```mermaid
graph TD
  A[IssueList Component] --> B[shadcn Table]
  A --> C[shadcn Dialog]
  C --> D[IssueForm]
  D --> E[shadcn Form]
  D --> F[Zod Validation]
  E --> G[shadcn Input Fields]
  E --> H[shadcn Select Dropdowns]
  A --> I[shadcn Pagination]
```

This ensures every specification is self-documenting and visually clear.
