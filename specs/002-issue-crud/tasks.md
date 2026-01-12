# Tasks: Core Issue Data Operations

**Input**: Design documents from `/specs/002-issue-crud/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/issues-api.yaml, quickstart.md

**Tests**: This feature does not explicitly request tests. Tasks focus on implementation with manual verification via curl commands per quickstart.md.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Project structure**: `server/src/`, `server/tests/`, `server/migrations/` per plan.md
- All file paths relative to repository root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and dependency installation

- [X] T001 Install Joi validation library: `cd server && npm install joi`
- [X] T002 [P] Verify existing database connection pool from Milestone 1 in server/src/config/database.js

**Checkpoint**: Dependencies installed, database connectivity confirmed

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 Create database migration file server/migrations/001_create_issues_table.sql with ENUM types, issues table, trigger function, and index per data-model.md
- [X] T004 Run migration against local PostgreSQL: `psql -U postgres -d trial_issues -f server/migrations/001_create_issues_table.sql`
- [X] T005 Verify schema creation: `psql -U postgres -d trial_issues -c "\d+ issues"` (expect 8 columns with correct types)
- [X] T006 [P] Create Issue model with Joi validation schemas in server/src/models/issue.js (issueSchema for create, issueUpdateSchema for update)
- [X] T007 [P] Create validation middleware wrapper in server/src/middleware/validation.js (validateRequest function)

**Checkpoint**: Foundation ready - database schema deployed, validation framework ready, user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Create New Issue (Priority: P1) 🎯 MVP

**Goal**: Trial coordinators can document new issues with validation

**Independent Test**: POST /issues with valid data returns 201 with generated UUID, created_at, updated_at. Invalid data returns 400 with field-level errors.

**Success Criteria**: SC-001 (create in <2s), SC-006 (validation errors <500ms)

### Implementation for User Story 1

- [X] T008 [US1] Implement POST /issues endpoint in server/src/routes/issues.js with validateRequest(issueSchema) middleware
- [X] T009 [US1] Add INSERT query with RETURNING * to return created issue with generated id and timestamps
- [X] T010 [US1] Register issues router in server/src/app.js: `app.use('/issues', issuesRouter)`
- [X] T011 [US1] Verify with curl: Create issue with all fields → expect 201 + UUID
- [X] T012 [US1] Verify validation: Create issue missing title → expect 400 + field error details
- [X] T013 [US1] Verify validation: Create issue with invalid severity "urgent" → expect 400 + enum values listed

**Checkpoint**: At this point, User Story 1 should be fully functional - can create issues and get proper validation errors

---

## Phase 4: User Story 2 - View Issue Details (Priority: P1)

**Goal**: Coordinators can retrieve full details of a specific issue by ID

**Independent Test**: GET /issues/:id with existing UUID returns 200 with all fields. Non-existent UUID returns 404.

**Success Criteria**: SC-002 (retrieve in <1s)

### Implementation for User Story 2

- [X] T014 [US2] Implement GET /issues/:id endpoint in server/src/routes/issues.js
- [X] T015 [US2] Add SELECT query with parameterized id, return 404 if rows.length === 0
- [X] T016 [US2] Verify with curl: Get existing issue → expect 200 with full issue object
- [X] T017 [US2] Verify with curl: Get non-existent UUID → expect 404 {"error": "Issue not found"}

**Checkpoint**: User Stories 1 AND 2 both work independently (create → retrieve by ID)

---

## Phase 5: User Story 3 - View All Issues (Priority: P1)

**Goal**: Coordinators can see paginated list of all issues sorted by creation date

**Independent Test**: GET /issues returns paginated array with metadata. Pagination parameters work correctly.

**Success Criteria**: SC-003 (list 100 issues in <2s), SC-007 (pagination boundaries correct)

### Implementation for User Story 3

- [X] T018 [US3] Implement GET /issues endpoint in server/src/routes/issues.js with query params (page, pageSize)
- [X] T019 [US3] Add COUNT query to get total issues for pagination metadata
- [X] T020 [US3] Add SELECT query with ORDER BY created_at DESC, LIMIT, OFFSET for paginated data
- [X] T021 [US3] Calculate pagination metadata: total, page, pageSize, totalPages (Math.ceil(total / pageSize))
- [X] T022 [US3] Return response: {issues: [...], pagination: {...}}
- [X] T023 [US3] Verify with curl: GET /issues → expect default pagination (page=1, pageSize=20)
- [X] T024 [US3] Verify with curl: GET /issues?page=2&pageSize=10 → expect correct offset (10-19)
- [X] T025 [US3] Verify with curl: Empty database → expect {issues: [], pagination: {total: 0, totalPages: 0}}

**Checkpoint**: User Stories 1, 2, AND 3 all work independently (create → retrieve → list with pagination)

---

## Phase 6: User Story 4 - Update Existing Issue (Priority: P2)

**Goal**: Coordinators can modify issue fields with updated_at timestamp auto-updated

**Independent Test**: PUT /issues/:id with field updates returns 200 with modified data and new updated_at. Concurrent updates don't corrupt data.

**Success Criteria**: SC-004 (update in <2s), SC-008 (concurrent update protection), SC-006 (validation)

### Implementation for User Story 4

- [X] T026 [US4] Implement PUT /issues/:id endpoint in server/src/routes/issues.js with validateRequest(issueUpdateSchema)
- [X] T027 [US4] Extract validated fields and build dynamic SET clause with parameterized values
- [X] T028 [US4] Implement transaction with SELECT FOR UPDATE to lock row during update (per research.md decision)
- [X] T029 [US4] Execute UPDATE query with dynamic fields, return 404 if lockResult.rows.length === 0
- [X] T030 [US4] COMMIT transaction and return updated issue (with new updated_at from trigger)
- [X] T031 [US4] Add ROLLBACK on error and client.release() in finally block
- [X] T032 [US4] Verify with curl: Update status "open" → "in_progress" → expect 200 with updated_at changed
- [X] T033 [US4] Verify with curl: Update multiple fields → expect all fields persisted
- [X] T034 [US4] Verify validation: Update severity to "urgent" → expect 400 + enum error
- [X] T035 [US4] Verify with curl: Update non-existent UUID → expect 404

**Checkpoint**: User Stories 1-4 all work (create → read → list → update with concurrency protection)

---

## Phase 7: User Story 5 - Delete Issue (Priority: P3)

**Goal**: Coordinators can permanently remove issues

**Independent Test**: DELETE /issues/:id returns 204, subsequent GET returns 404, list excludes deleted issue.

**Success Criteria**: SC-005 (delete in <2s)

### Implementation for User Story 5

- [X] T036 [US5] Implement DELETE /issues/:id endpoint in server/src/routes/issues.js
- [X] T037 [US5] Execute DELETE query with parameterized id, check rowCount
- [X] T038 [US5] Return 404 if rowCount === 0, otherwise return 204 No Content
- [X] T039 [US5] Verify with curl: Delete existing issue → expect 204 (no body)
- [X] T040 [US5] Verify with curl: GET deleted issue → expect 404
- [X] T041 [US5] Verify with curl: GET /issues list → deleted issue absent
- [X] T042 [US5] Verify with curl: Delete non-existent UUID → expect 404

**Checkpoint**: All 5 user stories complete and independently functional (full CRUD lifecycle)

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories and deployment validation

- [X] T043 [P] Add database migration to AWS RDS: SSH to EC2, run migration per quickstart.md Phase 5
- [X] T044 [P] Test CREATE operation against AWS RDS endpoint (quickstart.md Phase 5 Step 3)
- [X] T045 [P] Test READ operation against AWS RDS endpoint
- [X] T046 [P] Test LIST operation against AWS RDS endpoint
- [X] T047 [P] Test UPDATE operation against AWS RDS endpoint
- [X] T048 [P] Test DELETE operation against AWS RDS endpoint
- [X] T049 Verify data persistence: Create issue on RDS, restart pm2 app, verify issue still exists (SC-010)
- [X] T050 [P] Verify all success criteria checklist items from quickstart.md lines 471-515
- [X] T051 [P] Review error sanitization: Ensure no DB credentials leaked in error responses (FR-023, SC-006)

**Checkpoint**: Feature complete, tested locally and on AWS RDS, ready for production pilot

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phases 3-7)**: All depend on Foundational phase completion
  - User Story 1 (P1): Can start after Phase 2 - No dependencies on other stories
  - User Story 2 (P1): Can start after Phase 2 - No dependencies on other stories
  - User Story 3 (P1): Can start after Phase 2 - No dependencies on other stories
  - User Story 4 (P2): Can start after Phase 2 - No dependencies (uses existing issues from US1)
  - User Story 5 (P3): Can start after Phase 2 - No dependencies (uses existing issues from US1)
- **Polish (Phase 8)**: Depends on all user stories being complete

### User Story Dependencies

**All user stories are independently testable** - no cross-story dependencies:

- **User Story 1**: Create issues (foundational operation, fully independent)
- **User Story 2**: Read by ID (independent, can test with issues created by US1)
- **User Story 3**: List with pagination (independent, can test with issues created by US1)
- **User Story 4**: Update issues (independent, can test with issues created by US1)
- **User Story 5**: Delete issues (independent, can test with issues created by US1)

### Within Each User Story

- Implementation tasks within a story must follow the listed order
- Verification with curl happens after implementation
- Each story concludes with a checkpoint confirming independent functionality

### Parallel Opportunities

- **Phase 1**: Both setup tasks can run in parallel
- **Phase 2**: T006 (models) and T007 (middleware) can run in parallel after T005 completes
- **Phase 3-7**: If team capacity allows, User Stories 1-5 can be implemented in parallel after Phase 2 completes
  - Each story has its own route handler section
  - No file conflicts between stories
  - All use shared models/middleware from Phase 2
- **Phase 8**: AWS testing tasks T043-T048 and T050-T051 can run in parallel after T049

---

## Parallel Example: Foundational Phase

```bash
# After database migration completes (T003-T005):
Task: "Create Issue model with Joi validation schemas in server/src/models/issue.js"
Task: "Create validation middleware wrapper in server/src/middleware/validation.js"
# These write to different files, no dependencies between them
```

---

## Parallel Example: Multiple User Stories

```bash
# After Foundational phase completes, with 3 developers:
Developer A: Phase 3 (User Story 1 - Create)
Developer B: Phase 4 (User Story 2 - Read)
Developer C: Phase 5 (User Story 3 - List)

# Each developer works on different endpoint in server/src/routes/issues.js
# Merge conflicts minimal - different router methods
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (install Joi, verify DB)
2. Complete Phase 2: Foundational (database schema, validation framework)
3. Complete Phase 3: User Story 1 (CREATE endpoint)
4. **STOP and VALIDATE**: Test POST /issues with curl, verify validation
5. Deploy/demo if ready → Coordinators can document issues

**At this point**: You have a minimal but functional issue tracking system (CREATE only)

### Incremental Delivery (Recommended)

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 (CREATE) → Test independently → Deploy/Demo ✅ MVP
3. Add User Story 2 (READ) → Test independently → Deploy/Demo ✅ Can view created issues
4. Add User Story 3 (LIST) → Test independently → Deploy/Demo ✅ Can browse all issues
5. Add User Story 4 (UPDATE) → Test independently → Deploy/Demo ✅ Can track issue evolution
6. Add User Story 5 (DELETE) → Test independently → Deploy/Demo ✅ Full CRUD complete
7. Complete Phase 8 (AWS deployment validation) → Production ready

Each story adds value without breaking previous stories.

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together (Phase 1-2)
2. Once Foundational is done:
   - Developer A: User Story 1 (CREATE)
   - Developer B: User Story 2 (READ)
   - Developer C: User Story 3 (LIST)
3. After P1 stories complete:
   - Developer A: User Story 4 (UPDATE)
   - Developer B: User Story 5 (DELETE)
   - Developer C: Phase 8 prep (AWS migration script)
4. All developers: Phase 8 (AWS validation)

Stories complete and integrate independently.

---

## Notes

- [P] tasks = different files, no dependencies between them
- [Story] label maps task to specific user story for traceability (US1, US2, US3, US4, US5)
- Each user story should be independently completable and testable
- No automated tests requested - use manual curl verification per quickstart.md
- Commit after each task or logical group (e.g., after each user story phase)
- Stop at any checkpoint to validate story independently
- All CRUD operations use shared validation middleware from Phase 2
- UPDATE endpoint uses SELECT FOR UPDATE for concurrent write protection per research.md
- Database trigger auto-updates updated_at timestamp (no application logic needed)
- All endpoints use existing error handling middleware from Milestone 1

---

## Task Summary

**Total Tasks**: 51
- Phase 1 (Setup): 2 tasks
- Phase 2 (Foundational): 5 tasks
- Phase 3 (User Story 1 - CREATE): 6 tasks
- Phase 4 (User Story 2 - READ): 4 tasks
- Phase 5 (User Story 3 - LIST): 8 tasks
- Phase 6 (User Story 4 - UPDATE): 10 tasks
- Phase 7 (User Story 5 - DELETE): 7 tasks
- Phase 8 (Polish & AWS): 9 tasks

**Parallel Opportunities**: 13 tasks marked [P] can run in parallel within their phase

**Suggested MVP Scope**: Phase 1 + Phase 2 + Phase 3 (User Story 1 only) = 13 tasks → Coordinators can create issues

**Full P1 Features**: Phase 1-5 (User Stories 1-3) = 25 tasks → Complete read/write/list capability
