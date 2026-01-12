# Tasks: Search, Filtering & Analytics

**Input**: Design documents from `/specs/003-search-filter-analytics/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are NOT explicitly requested in the spec. This task list focuses on implementation with manual verification via curl commands per quickstart.md.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Backend**: `server/src/` for Node.js Express application
- **Migrations**: `server/migrations/` for PostgreSQL schema changes
- Paths follow existing Milestone 2 structure

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install new dependencies and create database migration for FTS

- [x] T001 Install csv-parse and multer dependencies by running `npm install csv-parse multer` in server/
- [x] T002 Create FTS migration file server/migrations/002_add_fts_index.sql with tsvector column and GIN index per data-model.md
- [x] T003 Run migration on local PostgreSQL: `psql -U postgres -d trial_issue_log -f server/migrations/002_add_fts_index.sql`
- [x] T004 Verify migration succeeded by checking `\d issues` shows title_search column

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Add query parameter validation schema and upload middleware needed by all user stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T005 Add issueQuerySchema to server/src/models/issue.js with Joi validation for q, status, severity, page, pageSize parameters per data-model.md validation rules
- [x] T006 [P] Create server/src/middleware/upload.js with multer memory storage config for CSV files (1MB max, .csv only)
- [x] T007 [P] Create server/src/services/ directory for service layer files
- [x] T008 Verify existing GET /issues endpoint works before extending it

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Search Issues by Title (Priority: P1) 🎯 MVP

**Goal**: Enable full-text search on issue titles using PostgreSQL FTS

**Independent Test**: `curl "http://localhost:3000/issues?q=consent"` returns only issues with "consent" in title

### Implementation for User Story 1

- [x] T009 [US1] Add search query builder function to server/src/routes/issues.js that converts q parameter to plainto_tsquery
- [x] T010 [US1] Extend GET /issues to accept q query parameter and add FTS WHERE clause when provided
- [x] T011 [US1] Add ts_rank ordering when search term is present (relevance-based sorting)
- [x] T012 [US1] Handle empty q parameter by returning all issues (no FTS filter applied)
- [x] T013 [US1] Test search: create test issue with title "Missing consent form" and search for "consent"
- [x] T014 [US1] Test partial match: search for "blood" should find "Blood pressure error"
- [x] T015 [US1] Test no results: search for "xyz123" should return empty array with pagination showing total: 0

**Checkpoint**: User Story 1 (Search) is complete - coordinators can now find issues by title keyword

---

## Phase 4: User Story 2 - Filter Issues by Status (Priority: P1)

**Goal**: Enable filtering issues by status (open, in_progress, resolved)

**Independent Test**: `curl "http://localhost:3000/issues?status=open"` returns only open issues

### Implementation for User Story 2

- [x] T016 [US2] Extend GET /issues to accept status query parameter with Joi enum validation
- [x] T017 [US2] Add status WHERE clause to query builder when status parameter provided
- [x] T018 [US2] Test status filter: create issues with different statuses and verify filtering works
- [x] T019 [US2] Test status + pagination: verify pagination metadata is correct when filtering

**Checkpoint**: User Story 2 (Status Filter) is complete - coordinators can filter by workflow status

---

## Phase 5: User Story 3 - Filter Issues by Severity (Priority: P1)

**Goal**: Enable filtering issues by severity (minor, major, critical)

**Independent Test**: `curl "http://localhost:3000/issues?severity=critical"` returns only critical issues

### Implementation for User Story 3

- [x] T020 [US3] Extend GET /issues to accept severity query parameter with Joi enum validation
- [x] T021 [US3] Add severity WHERE clause to query builder when severity parameter provided
- [x] T022 [US3] Test severity filter: create issues with different severities and verify filtering works

**Checkpoint**: User Story 3 (Severity Filter) is complete - coordinators can filter by priority level

---

## Phase 6: User Story 4 - Combine Multiple Filters (Priority: P2)

**Goal**: Allow combining search with status and severity filters using AND logic

**Independent Test**: `curl "http://localhost:3000/issues?q=consent&status=open&severity=critical"` combines all filters

### Implementation for User Story 4

- [x] T023 [US4] Refactor query builder to dynamically combine search + status + severity filters with AND logic
- [x] T024 [US4] Update COUNT query to also apply filters for accurate pagination metadata
- [x] T025 [US4] Test combined: search "consent" + status "open" returns only matching issues
- [x] T026 [US4] Test combined: status "open" + severity "critical" returns only critical open issues
- [x] T027 [US4] Test empty result: combined filters returning zero results shows total: 0

**Checkpoint**: User Story 4 (Combined Filters) is complete - coordinators can perform precise searches

---

## Phase 7: User Story 5 - View Dashboard Aggregations (Priority: P2)

**Goal**: Provide counts of issues grouped by status and severity for dashboard display

**Independent Test**: `curl "http://localhost:3000/issues/dashboard"` returns statusCounts and severityCounts objects

### Implementation for User Story 5

- [x] T028 [US5] Create GET /issues/dashboard route in server/src/routes/issues.js
- [x] T029 [US5] Implement status count query: SELECT status, COUNT(*) FROM issues GROUP BY status
- [x] T030 [US5] Implement severity count query: SELECT severity, COUNT(*) FROM issues GROUP BY severity
- [x] T031 [US5] Return combined response with statusCounts and severityCounts objects per contracts/issues-api.yaml
- [x] T032 [US5] Handle empty database: return all counts as 0 (not null or error)
- [x] T033 [US5] Test dashboard: verify counts match actual database totals after CRUD operations

**Checkpoint**: User Story 5 (Dashboard) is complete - coordinators can see issue overview at a glance

---

## Phase 8: User Story 6 - Import Issues from CSV (Priority: P3)

**Goal**: Bulk import issues from CSV file with all-or-nothing transaction semantics

**Independent Test**: `curl -X POST "http://localhost:3000/issues/import" -F "file=@issues.csv"` imports all rows

### Implementation for User Story 6

- [x] T034 [US6] Create server/src/services/csvImport.js with parseCSV function using csv-parse library
- [x] T035 [US6] Implement CSV header validation: require title, description, site, severity, status columns
- [x] T036 [US6] Implement row validation using existing Joi issueSchema from server/src/models/issue.js
- [x] T037 [US6] Implement row limit check: reject files with more than 1000 data rows
- [x] T038 [US6] Collect all validation errors before returning (row number, field, message format)
- [x] T039 [US6] Implement bulk insert with transaction: BEGIN, INSERT all rows, COMMIT (or ROLLBACK on error)
- [x] T040 [US6] Create POST /issues/import route in server/src/routes/issues.js using multer upload middleware
- [x] T041 [US6] Return 201 with {message, count} on success per contracts/issues-api.yaml
- [x] T042 [US6] Return 400 with {error, details} on validation failure per contracts/issues-api.yaml
- [x] T043 [US6] Test valid import: create issues.csv with 4 sample rows per assignment spec and import
- [x] T044 [US6] Test validation error: CSV with invalid severity value should reject entire file
- [x] T045 [US6] Test missing column: CSV without title column should return clear error message
- [x] T046 [US6] Test empty file: CSV with only headers should return count: 0 (not an error)

**Checkpoint**: User Story 6 (CSV Import) is complete - coordinators can bulk import issues

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, AWS deployment, documentation

- [x] T047 Create sample issues.csv file at server/issues.csv with 4 sample rows per assignment specification
- [x] T048 Run all manual tests from quickstart.md verification checklist against local PostgreSQL
- [x] T049 Deploy migration 002_add_fts_index.sql to AWS RDS (run: `./deploy/redeploy-aws.sh --migrate 002`)
- [x] T050 Test all endpoints against AWS RDS: search, filters, dashboard, CSV import
- [x] T051 Verify no credentials leak in error responses (check error sanitizer handles new endpoints)
- [x] T052 Update README.md with new API endpoint examples for search, filters, dashboard, and import

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-8)**: All depend on Foundational phase completion
  - US1-US3 (P1): Core search and filter functionality
  - US4-US5 (P2): Combined filters and dashboard
  - US6 (P3): CSV import
- **Polish (Phase 9)**: Depends on all user stories being complete

### User Story Dependencies

| Story | Priority | Depends On | Can Start After |
|-------|----------|------------|-----------------|
| US1 (Search) | P1 | Foundational | Phase 2 complete |
| US2 (Status Filter) | P1 | Foundational | Phase 2 complete |
| US3 (Severity Filter) | P1 | Foundational | Phase 2 complete |
| US4 (Combined) | P2 | US1, US2, US3 | Search + both filters working |
| US5 (Dashboard) | P2 | Foundational | Phase 2 complete |
| US6 (CSV Import) | P3 | Foundational | Phase 2 complete |

### Parallel Opportunities

**After Phase 2 (Foundational) completes, these can run in parallel:**
- US1 (Search) and US5 (Dashboard) - different endpoints, no overlap
- US2 (Status Filter) and US3 (Severity Filter) - same file but different code paths

**Sequential requirements:**
- US4 depends on US1, US2, US3 completing first (needs all filter types)
- US6 (CSV) is independent and can run in parallel with US4/US5

---

## Parallel Example: P1 Stories After Foundation

```bash
# After Phase 2 completes, launch P1 stories in parallel:

# Thread 1: Search (US1)
Task: "Add search query builder to server/src/routes/issues.js"
Task: "Test search with consent keyword"

# Thread 2: Dashboard (US5) - independent endpoint
Task: "Create GET /issues/dashboard route"
Task: "Test dashboard counts"

# Thread 3: Status/Severity filters (US2+US3)
Task: "Add status filter to GET /issues"
Task: "Add severity filter to GET /issues"
```

---

## Implementation Strategy

### MVP First (User Story 1 + 2 + 3)

1. Complete Phase 1: Setup (dependencies, migration)
2. Complete Phase 2: Foundational (validation schemas, middleware)
3. Complete Phase 3-5: Core search and filters (P1 stories)
4. **STOP and VALIDATE**: Test search and filters independently
5. Demonstrate: "Users can search and filter issues"

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. Add Search (US1) → Test independently → MVP milestone!
3. Add Status Filter (US2) → Test independently
4. Add Severity Filter (US3) → Test independently
5. Add Combined Filters (US4) → Test full filtering
6. Add Dashboard (US5) → Test aggregations
7. Add CSV Import (US6) → Test bulk operations
8. Polish + AWS deployment → Final delivery

### Time Estimate (per plan.md)

| Phase | Estimated Time |
|-------|----------------|
| Setup + Foundation | 30 min |
| Search (US1) | 45 min |
| Filters (US2+US3+US4) | 45 min |
| Dashboard (US5) | 30 min |
| CSV Import (US6) | 45 min |
| Polish + AWS | 30 min |
| **Total** | **~3.5 hours** |

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story can be independently tested via curl commands in quickstart.md
- Verify each feature works locally before AWS deployment
- Commit after each phase or logical group
- Sample issues.csv format per assignment: `title,description,site,severity,status,createdAt`
