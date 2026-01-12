# Tasks: User Interface & Interactions

**Input**: Design documents from `/specs/004-user-interface/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Tests NOT explicitly requested in specification. Test tasks excluded per guidelines.

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Include exact file paths in descriptions

## Path Conventions

- **Frontend**: `frontend/src/` for all React code
- **Server**: `server/` for backend (existing, minimal changes)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and Vite/React/Tailwind/shadcn setup

- [x] T001 Create frontend directory and initialize Vite React-TS project in frontend/
- [x] T002 Install core dependencies (react-hook-form, zod, @hookform/resolvers) in frontend/package.json
- [x] T003 [P] Install Radix UI primitives (@radix-ui/react-dialog, select, alert-dialog, slot, label, toast)
- [x] T004 [P] Install styling dependencies (tailwindcss, postcss, autoprefixer, class-variance-authority, clsx, tailwind-merge, lucide-react)
- [x] T005 Configure Tailwind CSS with shadcn theme variables in frontend/tailwind.config.js
- [x] T006 [P] Create CSS variables and base styles in frontend/src/index.css
- [x] T007 Configure TypeScript path aliases in frontend/tsconfig.json
- [x] T008 Configure Vite with path aliases and API proxy in frontend/vite.config.ts
- [x] T009 Create shadcn components.json configuration in frontend/components.json
- [x] T010 Create cn() utility helper in frontend/src/lib/utils.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core types, schemas, API client, and shadcn components required by ALL user stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Types and Schemas

- [ ] T011 Create Issue, Severity, Status types in frontend/src/types/issue.ts
- [ ] T012 [P] Create Pagination, API response types in frontend/src/types/api.ts
- [ ] T013 [P] Create FilterState, ModalState, LoadingState types in frontend/src/types/state.ts
- [ ] T014 [P] Create component props interfaces in frontend/src/types/components.ts
- [ ] T015 Create type barrel export in frontend/src/types/index.ts
- [ ] T016 Create Zod validation schemas (issueFormSchema, severitySchema, statusSchema) in frontend/src/lib/schemas.ts

### API Client

- [ ] T017 Implement API client with all CRUD operations in frontend/src/lib/api.ts
- [ ] T018 Add ApiError class with error type helpers in frontend/src/lib/api.ts

### Shared Hooks

- [ ] T019 Create useDebounce hook (300ms delay) in frontend/src/hooks/useDebounce.ts

### shadcn/ui Components (install via CLI)

- [ ] T020 [P] Add shadcn Button component to frontend/src/components/ui/button.tsx
- [ ] T021 [P] Add shadcn Card component to frontend/src/components/ui/card.tsx
- [ ] T022 [P] Add shadcn Table component to frontend/src/components/ui/table.tsx
- [ ] T023 [P] Add shadcn Badge component to frontend/src/components/ui/badge.tsx
- [ ] T024 [P] Add shadcn Input component to frontend/src/components/ui/input.tsx
- [ ] T025 [P] Add shadcn Textarea component to frontend/src/components/ui/textarea.tsx
- [ ] T026 [P] Add shadcn Select component to frontend/src/components/ui/select.tsx
- [ ] T027 [P] Add shadcn Dialog component to frontend/src/components/ui/dialog.tsx
- [ ] T028 [P] Add shadcn AlertDialog component to frontend/src/components/ui/alert-dialog.tsx
- [ ] T029 [P] Add shadcn Form component to frontend/src/components/ui/form.tsx
- [ ] T030 [P] Add shadcn Label component to frontend/src/components/ui/label.tsx
- [ ] T031 [P] Add shadcn Toast/Sonner component to frontend/src/components/ui/toast.tsx

### Layout Components

- [ ] T032 Create Header component with app title in frontend/src/components/Header.tsx
- [ ] T033 Create EmptyState component in frontend/src/components/EmptyState.tsx
- [ ] T034 Create main App shell with Header and content area in frontend/src/App.tsx
- [ ] T035 Update frontend/src/main.tsx to render App with proper imports

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - View Issue List (Priority: P1) 🎯 MVP

**Goal**: Display paginated table of issues with severity/status badges

**Independent Test**: Load app → verify table shows issues from API with pagination controls

### Implementation for User Story 1

- [ ] T036 [US1] Create useIssues hook with list fetching and pagination in frontend/src/hooks/useIssues.ts
- [ ] T037 [US1] Create SeverityBadge helper component in frontend/src/components/SeverityBadge.tsx
- [ ] T038 [P] [US1] Create StatusBadge helper component in frontend/src/components/StatusBadge.tsx
- [ ] T039 [US1] Create IssueTable component with columns (Title, Site, Severity, Status, Created) in frontend/src/components/IssueTable.tsx
- [ ] T040 [US1] Create Pagination component using shadcn in frontend/src/components/Pagination.tsx
- [ ] T041 [US1] Integrate IssueTable and Pagination in App.tsx with useIssues hook
- [ ] T042 [US1] Add loading skeleton state to IssueTable
- [ ] T043 [US1] Add EmptyState display when no issues exist

**Checkpoint**: User Story 1 complete - app displays paginated issue list with badges

---

## Phase 4: User Story 2 - Create New Issue (Priority: P1)

**Goal**: Modal form to create issues with validation

**Independent Test**: Click "New Issue" → fill form → submit → see new issue in list

### Implementation for User Story 2

- [ ] T044 [US2] Create IssueForm component with react-hook-form + Zod in frontend/src/components/IssueForm.tsx
- [ ] T045 [US2] Create IssueFormDialog wrapping IssueForm in Dialog in frontend/src/components/IssueFormDialog.tsx
- [ ] T046 [US2] Add createIssue function to useIssues hook in frontend/src/hooks/useIssues.ts
- [ ] T047 [US2] Add "New Issue" button to App.tsx toolbar area
- [ ] T048 [US2] Wire create modal open/close state and form submission in App.tsx
- [ ] T049 [US2] Add success toast notification on issue creation

**Checkpoint**: User Story 2 complete - can create issues via modal form

---

## Phase 5: User Story 3 - Edit Existing Issue (Priority: P1)

**Goal**: Edit button on each row opens pre-filled form modal

**Independent Test**: Click Edit on issue → modify field → save → see updated value in list

### Implementation for User Story 3

- [ ] T050 [US3] Add Edit button (Pencil icon) to IssueTable row actions in frontend/src/components/IssueTable.tsx
- [ ] T051 [US3] Add updateIssue function to useIssues hook in frontend/src/hooks/useIssues.ts
- [ ] T052 [US3] Extend IssueFormDialog to support edit mode (pre-populate form) in frontend/src/components/IssueFormDialog.tsx
- [ ] T053 [US3] Wire edit modal state (editingIssue, editOpen) in App.tsx
- [ ] T054 [US3] Add success toast notification on issue update

**Checkpoint**: User Story 3 complete - can edit issues via modal form

---

## Phase 6: User Story 4 - Delete Issue (Priority: P2)

**Goal**: Delete button with confirmation dialog

**Independent Test**: Click Delete → confirm → issue removed from list

### Implementation for User Story 4

- [ ] T055 [US4] Create DeleteConfirmDialog component using AlertDialog in frontend/src/components/DeleteConfirmDialog.tsx
- [ ] T056 [US4] Add Delete button (Trash2 icon) to IssueTable row actions in frontend/src/components/IssueTable.tsx
- [ ] T057 [US4] Add deleteIssue function to useIssues hook in frontend/src/hooks/useIssues.ts
- [ ] T058 [US4] Wire delete modal state (deletingIssue, deleteOpen) in App.tsx
- [ ] T059 [US4] Add success toast notification on issue deletion

**Checkpoint**: User Story 4 complete - can delete issues with confirmation

---

## Phase 7: User Story 5 - Search Issues (Priority: P1)

**Goal**: Search input with 300ms debounce filters issue list by title

**Independent Test**: Type "consent" → only matching issues appear after debounce

### Implementation for User Story 5

- [ ] T060 [US5] Create SearchInput component with search icon in frontend/src/components/SearchInput.tsx
- [ ] T061 [US5] Add search state and setSearch to useIssues hook in frontend/src/hooks/useIssues.ts
- [ ] T062 [US5] Integrate useDebounce in useIssues for search term in frontend/src/hooks/useIssues.ts
- [ ] T063 [US5] Add SearchInput to App.tsx toolbar and wire to useIssues
- [ ] T064 [US5] Ensure search resets pagination to page 1

**Checkpoint**: User Story 5 complete - search filters issue list with debounce

---

## Phase 8: User Story 6 & 7 - Filter by Status and Severity (Priority: P1)

**Goal**: Status and Severity dropdown filters

**Independent Test**: Select "Open" status → only open issues shown; select "Critical" severity → only critical shown

### Implementation for User Stories 6 & 7

- [ ] T065 [US6] [US7] Create FilterDropdowns component with Status and Severity selects in frontend/src/components/FilterDropdowns.tsx
- [ ] T066 [US6] [US7] Add filter state (statusFilter, severityFilter) to useIssues hook in frontend/src/hooks/useIssues.ts
- [ ] T067 [US6] [US7] Add FilterDropdowns to App.tsx toolbar and wire to useIssues
- [ ] T068 [US6] [US7] Ensure filters reset pagination to page 1
- [ ] T069 [US6] [US7] Display current filter selection visually in dropdowns

**Checkpoint**: User Stories 6 & 7 complete - can filter by status and severity

---

## Phase 9: User Story 8 - Combine Search and Filters (Priority: P2)

**Goal**: Search and filters work together with AND logic

**Independent Test**: Search "consent" + filter status "Open" → only open issues containing "consent"

### Implementation for User Story 8

- [ ] T070 [US8] Verify useIssues combines search + status + severity in API call in frontend/src/hooks/useIssues.ts
- [ ] T071 [US8] Add clear all filters button to toolbar in App.tsx
- [ ] T072 [US8] Update EmptyState to show different message for filtered empty results

**Checkpoint**: User Story 8 complete - combined search and filters work correctly

---

## Phase 10: User Story 9 - View Dashboard Analytics (Priority: P2)

**Goal**: Dashboard cards showing issue counts by status and severity

**Independent Test**: View dashboard → counts match actual database totals

### Implementation for User Story 9

- [ ] T073 [US9] Create useDashboard hook to fetch /issues/dashboard in frontend/src/hooks/useDashboard.ts
- [ ] T074 [US9] Create Dashboard component with 6 Card components in frontend/src/components/Dashboard.tsx
- [ ] T075 [US9] Add Dashboard to App.tsx above issue list section
- [ ] T076 [US9] Refresh dashboard counts after CRUD operations in App.tsx
- [ ] T077 [US9] Add loading skeleton to Dashboard component

**Checkpoint**: User Story 9 complete - dashboard shows live aggregation counts

---

## Phase 11: User Story 10 - Import Issues from CSV (Priority: P3)

**Goal**: CSV file upload with success/error feedback

**Independent Test**: Upload valid CSV → see success toast with count → issues appear in list

### Implementation for User Story 10

- [ ] T078 [US10] Create CSVImportButton component with file input in frontend/src/components/CSVImportButton.tsx
- [ ] T079 [US10] Add importCSV function to API client in frontend/src/lib/api.ts
- [ ] T080 [US10] Add CSVImportButton to App.tsx toolbar
- [ ] T081 [US10] Show loading indicator during upload
- [ ] T082 [US10] Display success toast with import count
- [ ] T083 [US10] Display error dialog with row-level validation failures
- [ ] T084 [US10] Refresh issue list and dashboard after successful import

**Checkpoint**: User Story 10 complete - CSV import with full error handling

---

## Phase 12: Polish & Cross-Cutting Concerns

**Purpose**: Responsive design, error handling, production build

### Responsive Design

- [ ] T085 [P] Add responsive breakpoints to Dashboard (stacked on mobile) in frontend/src/components/Dashboard.tsx
- [ ] T086 [P] Add horizontal scroll wrapper to IssueTable on mobile in frontend/src/components/IssueTable.tsx
- [ ] T087 [P] Stack toolbar controls on mobile in App.tsx
- [ ] T088 [P] Make modal dialogs full-width on mobile viewports

### Error Handling

- [ ] T089 Add global error boundary component in frontend/src/components/ErrorBoundary.tsx
- [ ] T090 Improve API error messages (map status codes to user-friendly text) in frontend/src/lib/api.ts
- [ ] T091 Add retry button to error states where appropriate

### Production Build

- [ ] T092 Configure production build output in frontend/vite.config.ts
- [ ] T093 Update server/src/app.js to serve static files from server/public/
- [ ] T094 Add build script to copy frontend/dist to server/public/
- [ ] T095 Verify frontend works when accessed via backend URL

### Final Validation

- [ ] T096 Manual test all user stories in browser (Chrome, Firefox, Safari)
- [ ] T097 Test responsive layout on mobile viewport
- [ ] T098 Verify no console errors during normal usage
- [ ] T099 Test with empty database (empty states work)
- [ ] T100 Test with 50+ issues (pagination works)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup - BLOCKS all user stories
- **User Stories (Phase 3-11)**: All depend on Foundational phase completion
- **Polish (Phase 12)**: Depends on all desired user stories being complete

### User Story Dependencies

| Story | Dependencies | Can Start After |
|-------|--------------|-----------------|
| US1 - View Issue List | Foundational | Phase 2 complete |
| US2 - Create Issue | US1 (needs table to display result) | T041 complete |
| US3 - Edit Issue | US2 (shares IssueForm) | T045 complete |
| US4 - Delete Issue | US1 (needs table rows) | T041 complete |
| US5 - Search | US1 (needs list to filter) | T041 complete |
| US6/7 - Filters | US1 (needs list to filter) | T041 complete |
| US8 - Combined Filters | US5, US6, US7 | T069 complete |
| US9 - Dashboard | Foundational only | Phase 2 complete |
| US10 - CSV Import | US1 (needs list to show imports) | T041 complete |

### Within Each User Story

- Hook updates before component updates
- Components before App.tsx integration
- Core functionality before polish (loading states, toasts)

### Parallel Opportunities

**Phase 2 (Foundational)**:
```bash
# All type files in parallel:
T011, T012, T013, T014

# All shadcn components in parallel:
T020, T021, T022, T023, T024, T025, T026, T027, T028, T029, T030, T031
```

**After Phase 2**:
```bash
# Independent user stories can run in parallel:
US1 (View List) + US9 (Dashboard) - completely independent

# US5 (Search) + US6/7 (Filters) + US4 (Delete) - after US1 complete
```

**Phase 12 (Polish)**:
```bash
# All responsive tasks in parallel:
T085, T086, T087, T088
```

---

## Parallel Example: User Story 1

```bash
# After T036 (useIssues hook) completes:
# Launch badge components in parallel:
Task T037: "Create SeverityBadge helper component"
Task T038: "Create StatusBadge helper component"

# Then IssueTable depends on badges:
Task T039: "Create IssueTable component"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T010)
2. Complete Phase 2: Foundational (T011-T035)
3. Complete Phase 3: User Story 1 (T036-T043)
4. **STOP and VALIDATE**: Can see paginated issue list in browser
5. Deploy/demo - this is a working MVP!

### Incremental Delivery

1. **Setup + Foundational** → Development environment ready
2. **+ US1** → View issues (MVP milestone!)
3. **+ US2 + US3** → Create and edit issues (CRUD milestone!)
4. **+ US4** → Delete issues (full CRUD!)
5. **+ US5 + US6/7** → Search and filter (discovery milestone!)
6. **+ US9** → Dashboard analytics (visibility milestone!)
7. **+ US10** → CSV import (data migration!)
8. **+ Polish** → Production ready!

### Recommended Single-Developer Order

1. T001-T035: Setup + Foundational
2. T036-T043: US1 View List (validate before continuing)
3. T044-T049: US2 Create Issue
4. T050-T054: US3 Edit Issue
5. T055-T059: US4 Delete Issue
6. T060-T064: US5 Search
7. T065-T069: US6/7 Filters
8. T070-T072: US8 Combined Filters
9. T073-T077: US9 Dashboard
10. T078-T084: US10 CSV Import
11. T085-T100: Polish

---

## Notes

- [P] tasks = different files, no dependencies within same task group
- [Story] labels map tasks to user stories for traceability
- Each user story should be independently testable after completion
- Commit after each task or logical group
- Stop at any checkpoint to validate before continuing
- Backend API already exists (Milestones 1-3) - no backend changes needed
