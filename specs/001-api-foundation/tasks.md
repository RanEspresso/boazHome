# Tasks: API Foundation & Data Connectivity

**Input**: Design documents from `/specs/001-api-foundation/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are NOT included in this milestone per spec (no explicit test request, focus on rapid infrastructure validation within 3-5 hour constraint)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Project uses `server/` directory structure per plan.md:
- Backend code: `server/src/`
- Tests: `server/tests/`
- Configuration: `server/.env.example`, `server/package.json`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create server/ directory structure (src/, src/config/, src/routes/, src/middleware/, tests/, tests/integration/, tests/unit/)
- [X] T002 Initialize Node.js project with package.json in server/ directory
- [X] T003 [P] Install dependencies: express, pg, dotenv in server/package.json
- [X] T004 [P] Install dev dependencies: jest, supertest, nodemon in server/package.json
- [X] T005 [P] Create .gitignore at repository root (node_modules/, .env, *.log, .DS_Store, dist/, build/)
- [X] T006 Create server/.env.example with placeholder environment variables (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, NODE_ENV, PORT)
- [X] T007 Create README.md at repository root with project title and placeholder sections (Setup, Run, Deploy, API Endpoints)
- [X] T008 Create db/ directory with placeholder README.md (for future milestones)

**Checkpoint**: Project structure complete, dependencies configured, ready for foundational implementation

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T009 Implement environment configuration loader in server/src/config/env.js (loads dotenv, validates required vars, exports config object)
- [X] T010 Implement database connection pool in server/src/config/database.js (pg.Pool with min/max connections, timeouts, graceful shutdown)
- [X] T011 Implement error sanitization utility in server/src/middleware/errorSanitizer.js (maps database error codes to safe messages, removes credentials)
- [X] T012 Implement error handling middleware in server/src/middleware/errorHandler.js (catches errors, sanitizes with errorSanitizer, returns structured JSON responses)
- [X] T013 Initialize Express app in server/src/app.js (require express, configure middleware, export app instance)
- [X] T014 Create server entry point in server/src/index.js or server/index.js (imports app, starts server on PORT, handles graceful shutdown)

**Checkpoint**: Foundation ready - database connection pool configured, environment loading works, error handling in place, Express app initialized. User story implementation can now begin in parallel.

---

## Phase 3: User Story 1 - System Health Verification (Priority: P1) 🎯 MVP

**Goal**: Implement health check endpoint that validates database connectivity and returns structured JSON responses

**Independent Test**: Start backend application and call GET /health endpoint - should return HTTP 200 with "healthy" status when database is connected, HTTP 503 when database is unreachable

### Implementation for User Story 1

- [X] T015 [US1] Implement health check route handler in server/src/routes/health.js (GET /health, executes SELECT 1 query, returns HealthResponse or HealthErrorResponse per contract)
- [X] T016 [US1] Register health check route in server/src/app.js (app.use('/health', healthRoute) after middleware setup)
- [X] T017 [US1] Test health check endpoint manually with curl or browser (start server, verify HTTP 200 with connected database, verify HTTP 503 with stopped database)

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently - health check endpoint operational, database connectivity validated, error responses sanitized

---

## Phase 4: User Story 2 - Local Development Setup (Priority: P2)

**Goal**: Verify local development workflow with environment variable configuration and Docker PostgreSQL setup

**Independent Test**: Create .env file with local PostgreSQL credentials, start application, verify health check succeeds

### Implementation for User Story 2

- [X] T018 [US2] Update README.md with local setup instructions (Prerequisites: Node.js LTS, PostgreSQL/Docker; Steps: clone repo, npm install, create .env, start database, npm start)
- [X] T019 [US2] Add Docker PostgreSQL setup instructions to README.md (docker run command with POSTGRES_DB=trial_issues, port 5432)
- [X] T020 [US2] Document environment variable configuration in README.md (copy .env.example to .env, edit with local credentials)
- [X] T021 [US2] Add npm scripts to server/package.json (start: node src/index.js, dev: nodemon src/index.js, test: jest)
- [X] T022 [US2] Test complete local development workflow (follow README.md steps, verify application starts, health check succeeds, connection pool works)

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently - local development fully documented and validated, developers can run system locally

---

## Phase 5: User Story 3 - AWS Deployment Verification (Priority: P3)

**Goal**: Document AWS deployment process and verify EC2-to-RDS connectivity

**Independent Test**: Deploy backend to EC2, configure RDS connection, access health check endpoint via public EC2 URL

### Implementation for User Story 3

- [X] T023 [US3] Add AWS deployment guide to README.md (RDS PostgreSQL provisioning: db.t3.micro, security groups, single-AZ)
- [X] T024 [US3] Document EC2 instance setup in README.md (t2.micro or t3.micro, Node.js LTS installation, application deployment, .env configuration)
- [X] T025 [US3] Document security group configuration in README.md (RDS: allow port 5432 from EC2 security group; EC2: allow port 3000 from internet for testing)
- [X] T026 [US3] Add process manager setup to README.md (pm2 or systemd service for application restart on EC2 reboot)
- [X] T027 [US3] Document AWS deployment validation steps in README.md (access http://[ec2-public-ip]:3000/health, verify HTTP 200, test connection after EC2 restart)

**Checkpoint**: All user stories should now be independently functional - AWS deployment process fully documented, EC2-to-RDS connectivity validated (when actually deployed)

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T028 [P] Add API endpoint examples to README.md (curl command for GET /health, example responses for HTTP 200 and HTTP 503)
- [X] T029 [P] Document architectural trade-offs in README.md (why Express.js, why pg over ORM, why RDS PostgreSQL, 3-5 hour context vs production scaling)
- [X] T030 [P] Add troubleshooting section to README.md (common errors: database connection failed, authentication error, missing env vars; solutions for each)
- [X] T031 Add "What Was Completed" section to README.md (list delivered features: health check endpoint, connection pooling, env config, local setup, AWS deployment guide)
- [X] T032 Add "Known Limitations" section to README.md (no database tables yet, no authentication, manual testing only, no monitoring/alerting)
- [X] T033 Verify all success criteria from spec.md (startup time <10s, health check <2s, no credential leakage, connection pool works, local setup works)

**Checkpoint**: All documentation complete, README.md covers setup/run/deploy/API/trade-offs, system ready for handoff

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion (T001-T008) - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational completion (T009-T014) - MVP implementation
- **User Story 2 (Phase 4)**: Depends on User Story 1 completion (T015-T017) - Builds on US1 by documenting local workflow
- **User Story 3 (Phase 5)**: Depends on User Story 1 completion (T015-T017) - Documents AWS deployment for same health check endpoint
- **Polish (Phase 6)**: Depends on all user stories being complete (T015-T027)

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories - **MVP STOPPING POINT**
- **User Story 2 (P2)**: Depends on User Story 1 (requires health check endpoint to exist for local testing) - Extends US1 with documentation
- **User Story 3 (P3)**: Depends on User Story 1 (requires health check endpoint to exist for AWS deployment) - Extends US1 with AWS deployment guide

### Within Each User Story

**User Story 1**:
1. T015: Implement health route (depends on T009-T014 foundational tasks)
2. T016: Register route in app.js (depends on T015)
3. T017: Manual testing (depends on T016)

**User Story 2**:
1. T018-T021: Documentation and npm scripts (can run in parallel [P] if split among team)
2. T022: Validate local workflow (depends on T018-T021)

**User Story 3**:
1. T023-T026: AWS documentation (can run in parallel [P] if split among team)
2. T027: Document validation steps (depends on T023-T026)

**Polish Phase**:
1. T028-T030: Documentation improvements (can run in parallel [P])
2. T031-T032: Completion and limitations documentation (sequential after T028-T030)
3. T033: Success criteria verification (depends on all previous tasks)

### Parallel Opportunities

- **Setup Phase**: T003, T004, T005 can run in parallel (different files)
- **Foundational Phase**: T009, T010, T011, T012 can run in parallel (different files, no cross-dependencies until T013 integrates them)
- **User Story 2**: T018, T019, T020, T021 can run in parallel (different sections of README.md and package.json)
- **User Story 3**: T023, T024, T025, T026 can run in parallel (different sections of README.md)
- **Polish Phase**: T028, T029, T030 can run in parallel (different sections of README.md)

---

## Parallel Example: Foundational Phase

```bash
# Launch foundational tasks together (different files):
Task T009: "Implement environment configuration loader in server/src/config/env.js"
Task T010: "Implement database connection pool in server/src/config/database.js"
Task T011: "Implement error sanitization utility in server/src/middleware/errorSanitizer.js"
Task T012: "Implement error handling middleware in server/src/middleware/errorHandler.js"

# Then sequentially:
Task T013: "Initialize Express app in server/src/app.js" (integrates T009-T012)
Task T014: "Create server entry point" (depends on T013)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only - Recommended for 3-5 Hour Window)

1. Complete Phase 1: Setup (T001-T008) → ~30 minutes
2. Complete Phase 2: Foundational (T009-T014) → ~1.5 hours
3. Complete Phase 3: User Story 1 (T015-T017) → ~30 minutes
4. **STOP and VALIDATE**: Test User Story 1 independently (health check endpoint works locally)
5. **Total Time**: ~2.5 hours → Leaves 0.5-2.5 hours for issues/testing

**MVP Deliverable**: Working health check endpoint, connection pooling, environment configuration, error handling, local testing validated

### Incremental Delivery (If Time Permits)

1. Complete Setup + Foundational → Foundation ready (~2 hours)
2. Add User Story 1 → Test independently → **MVP complete** (~30 minutes)
3. Add User Story 2 → Document local workflow → Enhanced developer experience (~45 minutes)
4. Add User Story 3 → Document AWS deployment → Deployment guide available (~45 minutes)
5. Add Polish → Complete README.md → Ready for handoff (~30 minutes)
6. **Total Time**: ~4.5 hours → Fits within 5-hour upper bound

### Parallel Team Strategy

With multiple developers (if available):

1. **Developer A**: Setup (T001-T008) alone → 30 minutes
2. **All Developers**: Foundational (T009-T012 in parallel, then T013-T014) → 1.5 hours
3. **Developer A**: User Story 1 (T015-T017) → 30 minutes
4. **Developer B**: User Story 2 (T018-T022) - can start after US1 complete → 45 minutes
5. **Developer C**: User Story 3 (T023-T027) - can start after US1 complete → 45 minutes
6. **All Developers**: Polish (T028-T033, some in parallel) → 30 minutes
7. **Total Wall-Clock Time**: ~3.5 hours with parallelization

---

## Notes

- [P] tasks = different files, no dependencies - can run in parallel
- [Story] label maps task to specific user story for traceability (US1, US2, US3)
- Each user story builds on User Story 1 (health check endpoint is the foundation)
- User Story 2 and 3 are primarily documentation tasks (fast to complete)
- Tests are not included per 3-5 hour constraint - manual testing via curl/browser is sufficient for MVP
- Verify health check endpoint works before moving to User Story 2 or 3
- Commit after each logical task group (e.g., after Phase 1, after Phase 2, after each user story)
- **MVP stopping point**: After T017 (User Story 1 complete) - you have working infrastructure validation
- If short on time: Skip User Story 3 (AWS deployment can be documented later based on actual deployment experience)

---

## Success Criteria Validation (Phase 6, Task T033)

After completing all tasks, verify these success criteria from spec.md:

- [ ] **SC-001**: Backend application starts within 10 seconds (test locally)
- [ ] **SC-002**: Health check endpoint responds within 2 seconds (test with curl timing)
- [ ] **SC-003**: System handles 100 concurrent requests (optional load test with `ab` or `wrk`)
- [ ] **SC-004**: Connection pool prevents resource leaks (monitor PostgreSQL connections during health checks)
- [ ] **SC-005**: Error messages never expose credentials (test with wrong .env credentials, check response)
- [ ] **SC-006**: Health check succeeds on AWS EC2 + RDS (when actually deployed)
- [ ] **SC-007**: Local developers can configure via .env only (verify with fresh .env setup)

---

## Task Summary

**Total Tasks**: 33
- **Setup**: 8 tasks (T001-T008)
- **Foundational**: 6 tasks (T009-T014)
- **User Story 1 (P1)**: 3 tasks (T015-T017) - **MVP**
- **User Story 2 (P2)**: 5 tasks (T018-T022)
- **User Story 3 (P3)**: 5 tasks (T023-T027)
- **Polish**: 6 tasks (T028-T033)

**Parallel Opportunities**: 11 tasks marked [P]

**Independent Test Criteria**:
- **US1**: Health check endpoint returns HTTP 200 with database connected, HTTP 503 when database unreachable
- **US2**: Follow README.md local setup steps, verify application starts and health check succeeds
- **US3**: Follow README.md AWS deployment guide, verify health check accessible via EC2 public URL (when deployed)

**Recommended MVP Scope**: Setup + Foundational + User Story 1 (T001-T017) = 17 tasks, ~2.5 hours, delivers working health check infrastructure
