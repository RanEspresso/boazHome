# Implementation Plan: API Foundation & Data Connectivity

**Branch**: `001-api-foundation` | **Date**: 2026-01-07 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-api-foundation/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Establish working connection between Node.js backend and RDS PostgreSQL to prove infrastructure is operational. Implements health check endpoint with database connectivity validation, connection pooling, environment-based configuration, and error handling that protects sensitive credentials. Supports both local development and AWS RDS deployment using the same codebase.

## Technical Context

**Language/Version**: Node.js LTS (v18 or v20 recommended per constitution requirement)
**Primary Dependencies**: Express.js (web framework), pg (PostgreSQL client), dotenv (environment configuration)
**Storage**: RDS PostgreSQL (AWS managed PostgreSQL for deployment), Local PostgreSQL or Docker (for development)
**Testing**: Jest (unit tests), Supertest (integration tests for HTTP endpoints)
**Target Platform**: AWS EC2 (t2.micro or t3.micro) + RDS PostgreSQL (db.t3.micro), Local development on macOS/Linux/Windows
**Project Type**: Web application (backend-only for this milestone - frontend in future milestones)
**Performance Goals**: Health check responds within 2 seconds, handles 100 concurrent requests, application starts within 10 seconds
**Constraints**: 3-5 hour development window, AWS free tier compatible, no credential leakage in logs/errors
**Scale/Scope**: Foundation for 2-user pilot with 2-week service lifetime

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle I: Deployment-First Validation
✅ **PASS** - Milestone 1 explicitly includes AWS deployment testing (if RDS instance can be provisioned safely). User Story 3 (P3) validates EC2-to-RDS connectivity.

### Principle II: Local-First Testing
✅ **PASS** - User Story 2 (P2) establishes local development setup. Integration tests with local PostgreSQL are part of success criteria. AWS testing is deployment verification only (User Story 3).

### Principle III: Cloud-Native Architecture with Pragmatic Choices
✅ **PASS** - Using RDS PostgreSQL (AWS managed service) per constitution requirement. No infrastructure-as-code for this foundational milestone (deferred to Phase 2 nice-to-have per constitution).

### Principle IV: Data Integrity Over Convenience
✅ **PASS** - FR-005 prevents credential leakage. FR-002 implements connection pooling to prevent resource exhaustion. No data corruption risk at this milestone (no data operations yet, only connectivity).

### Principle V: Search & Filtering Reliability
⚪ **N/A** - This milestone establishes infrastructure only. Search functionality not in scope until Milestone 3.

### Principle VI: Production-Grade Code Quality
✅ **PASS** - FR-004 requires separation of application vs. database errors. FR-005 mandates structured error responses without credential exposure. FR-010 requires graceful handling of connection failures.

### Principle VII: Time-Boxed Delivery (3-5 Hours Development, 2 Weeks Service Life)
✅ **PASS** - Scope limited to health check endpoint and database connectivity only. No feature development in this milestone. Aligns with rapid infrastructure validation within time box.

### Mandatory Deliverables
✅ **PASS** - README.md will include setup instructions (User Story 2), deployment instructions (User Story 3), and API endpoint examples (health check endpoint). Database schema documentation not applicable for this milestone (no tables created yet).

**Gate Status**: ✅ **ALL GATES PASSED** - Proceed to Phase 0 research.

---

## Post-Design Constitution Re-Check

*Re-evaluated after Phase 1 design completion*

### Principle I: Deployment-First Validation
✅ **PASS** - quickstart.md documents local setup with Docker PostgreSQL. AWS deployment validation remains in scope per User Story 3.

### Principle II: Local-First Testing
✅ **PASS** - quickstart.md provides complete local development setup (Docker PostgreSQL, npm commands). Integration tests validate health endpoint against real PostgreSQL. AWS testing remains deployment verification only.

### Principle III: Cloud-Native Architecture with Pragmatic Choices
✅ **PASS** - research.md confirms RDS PostgreSQL 14/15, db.t3.micro (AWS free tier compatible). Single-AZ deployment appropriate for 2-week pilot. No IaC in this milestone (deferred per constitution).

### Principle IV: Data Integrity Over Convenience
✅ **PASS** - contracts/health-endpoint.yaml specifies error sanitization (no credential exposure). research.md documents error sanitization middleware with allowlist approach. Connection pooling configured to prevent exhaustion.

### Principle V: Search & Filtering Reliability
⚪ **N/A** - No change from initial check. Search not in scope for this milestone.

### Principle VI: Production-Grade Code Quality
✅ **PASS** - API contract (OpenAPI 3.0.3 spec) defines structured error responses. research.md documents separation of concerns (config/, routes/, middleware/). Error handling distinguishes database vs. application errors.

### Principle VII: Time-Boxed Delivery (3-5 Hours Development, 2 Weeks Service Life)
✅ **PASS** - Scope remains tightly focused: health check endpoint + database connectivity only. quickstart.md targets <10 minute local setup, supporting rapid development within 3-5 hour window.

### Mandatory Deliverables
✅ **PASS** - plan.md documents server/ directory structure with README.md at root. quickstart.md will seed README.md content (setup, run, API examples). Database schema documentation deferred to Milestone 2 (no tables in this milestone).

**Post-Design Gate Status**: ✅ **ALL GATES PASSED** - Ready for implementation (/speckit.tasks).

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
server/                     # Backend application (Node.js + Express)
├── src/
│   ├── config/            # Environment configuration, DB connection setup
│   ├── routes/            # Express route handlers (health check endpoint)
│   ├── middleware/        # Error handling middleware
│   └── app.js             # Express app initialization
├── tests/
│   ├── integration/       # Integration tests (health check endpoint tests)
│   └── unit/              # Unit tests (connection pool, config loading)
├── .env.example           # Example environment variables
└── package.json           # Node.js dependencies (express, pg, dotenv, jest, supertest)

db/                         # Database schema and migrations (future milestones)
└── README.md              # Placeholder for database documentation

.gitignore                  # Exclude .env, node_modules
README.md                   # Project documentation (setup, run, deploy, API examples)
```

**Structure Decision**: Using `server/` directory structure per constitution Mandatory Deliverables section (Primary Option: "server/ (or root) for Node.js backend code + frontend/ for UI code"). Frontend will be added in future milestones (Milestone 4). This structure aligns with assignment deliverables expectations and provides clear separation between backend and frontend codebases.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No constitution violations. All gates passed.
