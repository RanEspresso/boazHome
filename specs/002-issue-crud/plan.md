# Implementation Plan: Core Issue Data Operations

**Branch**: `002-issue-crud` | **Date**: 2026-01-08 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-issue-crud/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement complete CRUD API for clinical trial issues with PostgreSQL persistence, field validation, pagination support, and automatic timestamp management. This milestone builds on the database connectivity from Milestone 1 and provides the data foundation for search/filtering (Milestone 3) and UI (Milestone 4).

**Primary Requirement**: Create, read, update, and delete issues with validation for required fields and enum constraints (severity: minor/major/critical, status: open/in_progress/resolved).

**Technical Approach**:
- RESTful API with Express.js routes for each CRUD operation
- PostgreSQL database with issues table using UUID primary keys
- Input validation library (Joi or Zod) for request validation
- Automatic timestamp management via database defaults and triggers
- Pagination using LIMIT/OFFSET with total count queries
- Concurrent write protection via database row-level locking

## Technical Context

**Language/Version**: Node.js LTS (v20.x)
**Primary Dependencies**: Express.js 4.x, pg (node-postgres) 8.x, Joi 17.x or Zod 3.x
**Storage**: RDS PostgreSQL 14+ (AWS managed service)
**Testing**: Jest 29.x with Supertest for integration tests
**Target Platform**: Linux server (Amazon Linux 2023 on EC2 t2.micro)
**Project Type**: Web application (backend API only for this milestone)
**Performance Goals**:
- Create/Update/Delete: < 2 seconds per operation
- Read single issue: < 1 second
- List 100 issues: < 2 seconds
- Pagination query: < 500ms for count + data fetch
**Constraints**:
- Must work on both local PostgreSQL and AWS RDS without code changes
- No soft deletes (permanent deletion only)
- No authentication (any client can perform any operation)
- Maximum text lengths: title 500 chars, description 10,000 chars, site 200 chars
**Scale/Scope**:
- Pilot: 2 concurrent users, <5K issues, 2-week service life
- Database scaling ceiling: ~5M issues on db.t3.micro (not implemented, documented only)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. Deployment-First Validation ✅ PASS
- **Requirement**: AWS deployment testing after milestone completion
- **Compliance**: Plan includes AWS RDS deployment testing after local integration tests pass
- **Action**: Deploy to existing AWS infrastructure from Milestone 1, test all CRUD operations against live RDS

### II. Local-First Testing ✅ PASS
- **Requirement**: Primary testing on local PostgreSQL
- **Compliance**: Jest + Supertest integration tests run locally before AWS deployment
- **Action**: Use existing local PostgreSQL setup (Docker or local install) for test suite

### III. Cloud-Native Architecture ✅ PASS
- **Requirement**: Use AWS managed services, data persists in RDS PostgreSQL
- **Compliance**: All issue data stored in RDS PostgreSQL, no file-based storage
- **Action**: Extend existing database connection pool from Milestone 1

### IV. Data Integrity Over Convenience ✅ PASS
- **Requirement**: Foreign keys enforced, input validation on API and database layers, concurrent writes protected
- **Compliance**:
  - Database enum types for severity and status (schema-level validation)
  - Joi/Zod validation on API requests (application-level validation)
  - Database row-level locking for concurrent write protection (SELECT FOR UPDATE or optimistic locking)
  - Permanent deletes (no soft delete complexity)
- **Action**: Implement validation middleware, database constraints, and locking strategy

### V. Search & Filtering Reliability ⚠️ DEFERRED
- **Requirement**: PostgreSQL FTS with GIN indexes
- **Compliance**: Out of scope for Milestone 2 - deferred to Milestone 3
- **Action**: None for this milestone

### VI. Production-Grade Code Quality ✅ PASS
- **Requirement**: Separation of concerns, structured errors, clean architecture
- **Compliance**:
  - Separate layers: routes (Express), validation (Joi/Zod), database access (pg), business logic
  - Structured error responses with consistent JSON format
  - Error sanitization from Milestone 1 already implemented
- **Action**: Follow existing architecture patterns from health check endpoint

### VII. Time-Boxed Delivery ✅ PASS
- **Requirement**: 3-5 hours development, 2-week service life
- **Compliance**:
  - Core CRUD operations are straightforward with existing database connection
  - Validation library reduces boilerplate
  - Pagination is standard LIMIT/OFFSET pattern
  - Estimated time: 4 hours (1hr database + 2hrs API + 1hr tests)
- **Action**: Prioritize P1 user stories (create, read, list), defer P3 (delete) if time-constrained

**GATE RESULT**: ✅ **PASS** - All applicable principles satisfied, ready for Phase 0 research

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
server/
├── src/
│   ├── routes/
│   │   ├── health.js         # Existing from Milestone 1
│   │   └── issues.js          # NEW: CRUD endpoints for issues
│   ├── models/
│   │   └── issue.js           # NEW: Issue model with validation schemas
│   ├── middleware/
│   │   ├── errorHandler.js    # Existing from Milestone 1
│   │   ├── errorSanitizer.js  # Existing from Milestone 1
│   │   └── validation.js      # NEW: Validation middleware wrapper
│   ├── config/
│   │   ├── database.js        # Existing from Milestone 1
│   │   └── env.js             # Existing from Milestone 1
│   ├── app.js                 # Existing - register new routes
│   └── index.js               # Existing - no changes
├── tests/
│   ├── integration/
│   │   ├── health.test.js     # Existing from Milestone 1
│   │   └── issues.test.js     # NEW: CRUD API integration tests
│   └── setup.js               # Test database setup/teardown
├── migrations/
│   └── 001_create_issues_table.sql  # NEW: Database schema migration
├── package.json               # Add Joi/Zod dependency
└── .env.example               # Update with any new variables
```

**Structure Decision**:
- Extend existing backend structure from Milestone 1
- No frontend code for this milestone (deferred to Milestone 4)
- Follow separation of concerns: routes, models, middleware, config
- Database migrations managed via manual SQL files (simple for pilot scope)

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

N/A - All constitution checks passed without violations

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
