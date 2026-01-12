# Implementation Plan: Search, Filtering & Analytics

**Branch**: `003-search-filter-analytics` | **Date**: 2026-01-08 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-search-filter-analytics/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement full-text search on issue titles, categorical filtering by status/severity, dashboard aggregations, and CSV import with validation. This milestone extends the existing CRUD API from Milestone 2 with search capabilities using PostgreSQL's native FTS, adds query parameter-based filtering to the existing list endpoint, provides aggregate counts for dashboard display, and bulk import via CSV file upload.

**Primary Requirement**: Enable coordinators to find issues via text search on titles, filter by status/severity, view dashboard counts, and bulk import issues from CSV files.

**Technical Approach**:
- PostgreSQL Full-Text Search (FTS) with GIN index on `issues.title` using tsvector
- Extend existing `GET /issues` endpoint with `q`, `status`, `severity` query parameters
- New `GET /issues/dashboard` endpoint for aggregate counts (GROUP BY queries)
- New `POST /issues/import` endpoint for CSV file upload with multipart/form-data
- CSV parsing with csv-parse library, all-or-nothing transaction semantics

## Technical Context

**Language/Version**: Node.js LTS (v20.x)
**Primary Dependencies**: Express.js 4.x, pg (node-postgres) 8.x, Joi 17.x (existing), csv-parse 5.x (new), multer 1.x (new for file upload)
**Storage**: RDS PostgreSQL 14+ (existing from Milestone 1-2)
**Testing**: Jest 29.x with Supertest for integration tests (existing)
**Target Platform**: Linux server (Amazon Linux 2023 on EC2 t2.micro)
**Project Type**: Web application (backend API only for this milestone)
**Performance Goals**:
- Search: < 1 second per query
- Filter: < 500ms per query
- Dashboard: < 500ms per query
- CSV import: < 10 seconds for 100 rows
**Constraints**:
- Must work on both local PostgreSQL and AWS RDS without code changes
- Search on title field only (per assignment specification)
- CSV import limited to 1000 rows maximum
- No authentication (any client can perform any operation)
**Scale/Scope**:
- Pilot: 2 concurrent users, <5K issues, 2-week service life
- Search index designed for up to 100K issues (not load-tested)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. Deployment-First Validation ✅ PASS
- **Requirement**: AWS deployment testing after milestone completion
- **Compliance**: Plan includes AWS RDS testing for search, filter, dashboard, and CSV import
- **Action**: Deploy migration to AWS RDS, test all new endpoints against live database

### II. Local-First Testing ✅ PASS
- **Requirement**: Primary testing on local PostgreSQL
- **Compliance**: Local integration tests using Jest + Supertest before AWS deployment
- **Action**: Use existing local PostgreSQL setup for test suite

### III. Cloud-Native Architecture ✅ PASS
- **Requirement**: Use AWS managed services, data persists in RDS PostgreSQL
- **Compliance**: All search indexes and data stored in RDS PostgreSQL
- **Action**: Extend existing database with FTS index (no new services)

### IV. Data Integrity Over Convenience ✅ PASS
- **Requirement**: Input validation, transaction semantics
- **Compliance**:
  - CSV import uses all-or-nothing transaction (BEGIN/COMMIT/ROLLBACK)
  - Joi validation for all new query parameters
  - Existing enum constraints enforced for imported data
- **Action**: Implement transaction wrapper for CSV bulk insert

### V. Search & Filtering Reliability ✅ PASS
- **Requirement**: PostgreSQL FTS with GIN indexes, title-only search per assignment
- **Compliance**:
  - GIN index on tsvector column for title search
  - No Elasticsearch or external search service
  - Filter combinations use indexed columns (status, severity)
- **Action**: Create migration for FTS index, implement search query with ts_rank

### VI. Production-Grade Code Quality ✅ PASS
- **Requirement**: Separation of concerns, structured errors
- **Compliance**:
  - Search/filter logic in routes layer (consistent with existing CRUD)
  - CSV parsing isolated in separate service file
  - Structured error responses for import validation failures
- **Action**: Follow existing architecture patterns from Milestone 2

### VII. Time-Boxed Delivery ✅ PASS
- **Requirement**: 3-5 hours development
- **Compliance**:
  - Extends existing endpoint (minimal new code)
  - PostgreSQL FTS is well-documented pattern
  - CSV parsing uses standard library
  - Estimated: 3-4 hours (1hr search + 1hr filters + 1hr dashboard + 1hr CSV)
- **Action**: Prioritize P1 stories (search, filters) before P3 (CSV import)

**GATE RESULT**: ✅ **PASS** - All principles satisfied, ready for Phase 0 research

## Project Structure

### Documentation (this feature)

```text
specs/003-search-filter-analytics/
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
│   │   └── issues.js         # EXTEND: Add search, filter, dashboard, import endpoints
│   ├── services/
│   │   └── csvImport.js      # NEW: CSV parsing and validation logic
│   ├── models/
│   │   └── issue.js          # EXTEND: Add query parameter validation schemas
│   ├── middleware/
│   │   ├── errorHandler.js   # Existing from Milestone 1
│   │   ├── errorSanitizer.js # Existing from Milestone 1
│   │   ├── validation.js     # Existing from Milestone 2
│   │   └── upload.js         # NEW: Multer configuration for CSV upload
│   ├── config/
│   │   ├── database.js       # Existing from Milestone 1
│   │   └── env.js            # Existing from Milestone 1
│   ├── app.js                # Existing - no changes needed
│   └── index.js              # Existing - no changes needed
├── tests/
│   ├── integration/
│   │   ├── health.test.js    # Existing from Milestone 1
│   │   ├── issues.test.js    # Existing from Milestone 2
│   │   ├── search.test.js    # NEW: Search integration tests
│   │   ├── filters.test.js   # NEW: Filter integration tests
│   │   ├── dashboard.test.js # NEW: Dashboard integration tests
│   │   └── csvImport.test.js # NEW: CSV import integration tests
│   └── setup.js              # Existing test database setup
├── migrations/
│   ├── 001_create_issues_table.sql  # Existing from Milestone 2
│   └── 002_add_fts_index.sql        # NEW: Full-text search index migration
├── package.json               # Add csv-parse, multer dependencies
└── .env.example               # No changes needed
```

**Structure Decision**:
- Extend existing backend structure from Milestone 2
- Add services/ directory for CSV import logic (separation of concerns)
- Add upload middleware for file handling
- Database migrations managed via manual SQL files (consistent with existing approach)

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

N/A - All constitution checks passed without violations

---

## Constitution Check: Post-Design Re-Evaluation

*Performed after Phase 1 design artifacts were created.*

### Artifact Review

| Artifact | Status | Notes |
|----------|--------|-------|
| research.md | ✅ Complete | 7 research topics, all decisions documented |
| data-model.md | ✅ Complete | Schema extension, migration plan documented |
| contracts/issues-api.yaml | ✅ Complete | OpenAPI 3.0 spec with all endpoints |
| quickstart.md | ✅ Complete | Usage examples, verification checklist |

### Re-Evaluation Results

| Principle | Pre-Design | Post-Design | Change |
|-----------|------------|-------------|--------|
| I. Deployment-First | ✅ PASS | ✅ PASS | No change |
| II. Local-First Testing | ✅ PASS | ✅ PASS | No change |
| III. Cloud-Native | ✅ PASS | ✅ PASS | No change |
| IV. Data Integrity | ✅ PASS | ✅ PASS | Confirmed: Transaction semantics in CSV import |
| V. Search & Filtering | ✅ PASS | ✅ PASS | Confirmed: GIN index, title-only search |
| VI. Code Quality | ✅ PASS | ✅ PASS | Confirmed: Service layer for CSV parsing |
| VII. Time-Boxed | ✅ PASS | ✅ PASS | No change |

### Design Decisions Validated

1. **PostgreSQL FTS**: Research confirmed tsvector/GIN approach is appropriate for scale (< 100K rows). No external dependencies.

2. **CSV Import Strategy**: All-or-nothing transaction semantics documented in research.md. Streaming parser handles memory efficiently.

3. **Query Parameter Design**: Extended existing endpoint pattern. Joi validation schemas consistent with Milestone 2.

4. **Dashboard Aggregation**: Simple GROUP BY queries sufficient for pilot scale. No materialized views or caching needed.

### Outstanding Risks

| Risk | Mitigation | Severity |
|------|------------|----------|
| FTS index size on RDS | Index < 1MB for pilot scale; monitor via RDS metrics | Low |
| CSV file size | Limited to 1MB / 1000 rows in multer config | Low |
| Concurrent imports | Not addressed (single-user assumption for pilot) | Low |

**POST-DESIGN GATE RESULT**: ✅ **PASS** - Design artifacts align with constitution principles. Ready for `/speckit.tasks`.
