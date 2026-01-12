# Feature Specification: User Interface & Interactions

**Feature Branch**: `004-user-interface`
**Created**: 2026-01-08
**Status**: Draft
**Input**: User description: "Milestone 4: User Interface & Interactions"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Issue List (Priority: P1)

A trial coordinator opens the application and needs to see all documented issues at a glance. They see a paginated table displaying issue title, site, severity, status, and creation date, allowing them to quickly scan the current state of all issues.

**Why this priority**: This is the entry point for all user interactions. Without a visible issue list, users cannot access any other functionality. The table is the foundation upon which all other UI features build.

**Independent Test**: Can be fully tested by loading the application and verifying the issue table displays data from the API with proper pagination controls, delivering immediate value of issue visibility.

**Acceptance Scenarios**:

1. **Given** the database contains 25 issues, **When** the coordinator loads the application, **Then** the first page of issues (default 20) is displayed in a table with columns for title, site, severity, status, and created date
2. **Given** the database contains 50 issues, **When** the coordinator navigates to page 2, **Then** issues 21-40 are displayed with pagination metadata showing current page and total pages
3. **Given** issues exist with various severities, **When** the coordinator views the list, **Then** severity values are displayed with visual indicators (color coding or badges)
4. **Given** issues exist with various statuses, **When** the coordinator views the list, **Then** status values are displayed with distinct visual treatment (badges with appropriate colors)
5. **Given** the database is empty, **When** the coordinator loads the application, **Then** an empty state message is displayed indicating no issues exist with a prompt to create one

---

### User Story 2 - Create New Issue (Priority: P1)

A trial coordinator discovers a protocol deviation and needs to immediately document it. They click "New Issue" button, fill out a form with required fields (title, description, site, severity, status), and submit to create the issue.

**Why this priority**: Issue creation is the primary value proposition. Without the ability to create issues through the UI, coordinators would need to use raw API calls, making the system unusable.

**Independent Test**: Can be fully tested by clicking New Issue, completing the form, submitting, and verifying the new issue appears in the list without page refresh.

**Acceptance Scenarios**:

1. **Given** the coordinator is viewing the issue list, **When** they click the "New Issue" button, **Then** a modal dialog opens with a form containing fields for title, description, site, severity, and status
2. **Given** the create form is open, **When** the coordinator fills all required fields with valid data and clicks Submit, **Then** the issue is created, the modal closes, and the new issue appears in the issue list without page refresh
3. **Given** the create form is open, **When** the coordinator leaves a required field empty and clicks Submit, **Then** validation errors are displayed next to the empty field and the form is not submitted
4. **Given** the create form is open, **When** the coordinator clicks Cancel or outside the modal, **Then** the modal closes without creating an issue
5. **Given** the create form is open, **When** the coordinator selects severity, **Then** only valid options (minor, major, critical) are available in the dropdown
6. **Given** the create form is open, **When** the coordinator selects status, **Then** only valid options (open, in_progress, resolved) are available in the dropdown

---

### User Story 3 - Edit Existing Issue (Priority: P1)

A trial coordinator needs to update an issue's details as the situation evolves (e.g., escalating severity from minor to critical, or changing status from open to in_progress). They click an Edit button on an issue row, modify fields in a form, and save changes.

**Why this priority**: Issue tracking requires the ability to update issue state over time. Without edit capability, the system cannot track issue lifecycle progression.

**Independent Test**: Can be fully tested by clicking Edit on an issue, modifying a field, saving, and verifying the change persists in the list without page refresh.

**Acceptance Scenarios**:

1. **Given** an issue exists in the list, **When** the coordinator clicks the Edit icon/button on that row, **Then** a modal dialog opens with the form pre-populated with the issue's current values
2. **Given** the edit form is open, **When** the coordinator modifies the status from "open" to "in_progress" and clicks Save, **Then** the modal closes and the issue list shows the updated status without page refresh
3. **Given** the edit form is open, **When** the coordinator clears a required field and clicks Save, **Then** validation errors are displayed and the form is not submitted
4. **Given** the edit form is open, **When** the coordinator clicks Cancel, **Then** the modal closes without saving changes

---

### User Story 4 - Delete Issue (Priority: P2)

A trial coordinator needs to remove an issue that was created by mistake or is a duplicate. They click a Delete button on an issue row, confirm the deletion in a confirmation dialog, and the issue is removed from the system.

**Why this priority**: Deletion is important for data hygiene but less critical than create/edit for daily workflow. Coordinators could mark issues as resolved as a workaround if delete was unavailable.

**Independent Test**: Can be fully tested by clicking Delete on an issue, confirming, and verifying the issue no longer appears in the list without page refresh.

**Acceptance Scenarios**:

1. **Given** an issue exists in the list, **When** the coordinator clicks the Delete icon/button on that row, **Then** a confirmation dialog appears asking "Are you sure you want to delete this issue?"
2. **Given** the delete confirmation is displayed, **When** the coordinator clicks Confirm/Delete, **Then** the issue is deleted from the database and removed from the list without page refresh
3. **Given** the delete confirmation is displayed, **When** the coordinator clicks Cancel, **Then** the dialog closes and the issue remains in the list
4. **Given** an issue is deleted, **When** the coordinator views the list, **Then** the deleted issue does not appear

---

### User Story 5 - Search Issues (Priority: P1)

A trial coordinator remembers part of an issue title (e.g., "consent") and wants to quickly find it. They type in a search box, and the issue list updates to show only matching issues.

**Why this priority**: Search is essential for issue discovery as the database grows. Without search, coordinators must manually scroll through paginated lists, which becomes unusable beyond 20-30 issues.

**Independent Test**: Can be fully tested by typing a search term and verifying the list updates to show only issues with matching titles.

**Acceptance Scenarios**:

1. **Given** issues exist with titles "Missing consent signature" and "Lab results delayed", **When** the coordinator types "consent" in the search box, **Then** only "Missing consent signature" appears in the results
2. **Given** the coordinator has typed a search term, **When** they clear the search box, **Then** the full paginated list of all issues is restored
3. **Given** the coordinator types a search term, **When** results are found, **Then** pagination applies to the filtered results
4. **Given** the coordinator types a search term that matches no issues, **When** results are displayed, **Then** an empty state message indicates no matching issues found
5. **Given** the coordinator is typing, **When** they pause typing, **Then** the search executes after a brief debounce delay (not on every keystroke)

---

### User Story 6 - Filter Issues by Status (Priority: P1)

A trial coordinator wants to focus on actionable issues. They select a status filter (e.g., "Open") from a dropdown, and the list updates to show only issues with that status.

**Why this priority**: Status filtering enables workflow management. Coordinators need to focus on open issues without wading through resolved ones.

**Independent Test**: Can be fully tested by selecting a status filter and verifying only issues with that status appear.

**Acceptance Scenarios**:

1. **Given** issues exist with various statuses, **When** the coordinator selects "Open" from the status filter, **Then** only issues with status "open" are displayed
2. **Given** a status filter is active, **When** the coordinator selects "All Statuses", **Then** all issues are displayed regardless of status
3. **Given** a status filter is active, **When** the coordinator views the filter dropdown, **Then** the currently selected filter is visually indicated

---

### User Story 7 - Filter Issues by Severity (Priority: P1)

A trial coordinator needs to prioritize critical issues. They select a severity filter (e.g., "Critical") from a dropdown, and the list updates to show only issues with that severity level.

**Why this priority**: Severity filtering enables risk-based prioritization. Critical issues may require immediate escalation.

**Independent Test**: Can be fully tested by selecting a severity filter and verifying only issues with that severity appear.

**Acceptance Scenarios**:

1. **Given** issues exist with various severities, **When** the coordinator selects "Critical" from the severity filter, **Then** only issues with severity "critical" are displayed
2. **Given** a severity filter is active, **When** the coordinator selects "All Severities", **Then** all issues are displayed regardless of severity
3. **Given** filters are active, **When** the coordinator views the filter dropdowns, **Then** currently selected filters are visually indicated

---

### User Story 8 - Combine Search and Filters (Priority: P2)

A trial coordinator wants to find specific issues using multiple criteria. They enter a search term and apply status/severity filters simultaneously, and the list shows only issues matching all criteria.

**Why this priority**: Combined filtering significantly improves discovery for larger datasets but requires individual filters to work first.

**Independent Test**: Can be fully tested by applying search term and filters together and verifying results match all criteria.

**Acceptance Scenarios**:

1. **Given** the coordinator has searched for "consent", **When** they also select status "Open", **Then** only open issues containing "consent" are displayed
2. **Given** multiple filters are active, **When** the coordinator clears one filter, **Then** remaining filters still apply
3. **Given** combined filters produce zero results, **When** the coordinator views the list, **Then** an appropriate empty state message is displayed

---

### User Story 9 - View Dashboard Analytics (Priority: P2)

A trial coordinator or manager wants a quick overview of the issue landscape. They view a dashboard section showing counts of issues grouped by status and by severity.

**Why this priority**: Dashboard provides strategic visibility. While individual issue operations are more critical for daily work, aggregations help with resource allocation decisions.

**Independent Test**: Can be fully tested by viewing dashboard cards and verifying counts match the actual database totals.

**Acceptance Scenarios**:

1. **Given** the database contains 10 open, 5 in_progress, and 3 resolved issues, **When** the coordinator views the dashboard, **Then** status cards show Open: 10, In Progress: 5, Resolved: 3
2. **Given** the database contains 4 minor, 8 major, and 6 critical issues, **When** the coordinator views the dashboard, **Then** severity cards show Minor: 4, Major: 8, Critical: 6
3. **Given** an issue is created, updated, or deleted, **When** the coordinator views/refreshes the dashboard, **Then** the counts reflect the current database state
4. **Given** the database is empty, **When** the coordinator views the dashboard, **Then** all counts display 0

---

### User Story 10 - Import Issues from CSV (Priority: P3)

A trial coordinator receives a batch of issues from an external source and needs to bulk import them. They click an Import button, select a CSV file, and the issues are created in the database.

**Why this priority**: CSV import is valuable for data migration but not required for daily workflow. The system is fully functional for manual issue entry without this.

**Independent Test**: Can be fully tested by uploading a valid CSV file and verifying all rows appear as issues in the list.

**Acceptance Scenarios**:

1. **Given** the coordinator clicks Import CSV, **When** they select a valid CSV file with 5 rows, **Then** a success message shows "5 issues imported successfully" and the issues appear in the list
2. **Given** the coordinator uploads a CSV with invalid data (wrong severity value), **When** import is attempted, **Then** an error message indicates which rows failed validation and why
3. **Given** the coordinator selects a file, **When** upload is in progress, **Then** a loading indicator is displayed
4. **Given** import fails, **When** the error is displayed, **Then** no partial data is inserted (all-or-nothing)

---

### Edge Cases

- **Network failure during operation**: What happens when API call fails? Display user-friendly error message without exposing technical details
- **Concurrent updates**: If another user updates an issue while form is open, handle gracefully (last-write-wins, no data loss)
- **Long titles/descriptions**: How does UI handle extremely long text? Truncate in table view with tooltip, show full text in form
- **Rapid filter changes**: If user rapidly changes filters, debounce to prevent excessive API calls
- **Session timeout**: No authentication in this pilot, but if API returns errors, show appropriate messages
- **Empty search/filter results**: Display helpful empty state, not blank screen
- **Mobile viewport**: Layout should adapt responsively to smaller screens
- **Form validation mismatch**: Client-side validation should match API validation to prevent confusion

## Requirements *(mandatory)*

### Functional Requirements

**Layout & Navigation**

- **FR-001**: System MUST display a single-page application with no full-page refreshes during normal operations
- **FR-002**: System MUST display a header with the application title "Trial Issue Log"
- **FR-003**: System MUST display a main content area with dashboard section and issue list section

**Issue List**

- **FR-004**: System MUST display issues in a table with columns: Title, Site, Severity, Status, Created Date
- **FR-005**: System MUST display severity values with color-coded badges (minor: gray, major: yellow/amber, critical: red)
- **FR-006**: System MUST display status values with color-coded badges (open: blue, in_progress: yellow, resolved: green)
- **FR-007**: System MUST support pagination with configurable page size (default: 20 items per page)
- **FR-008**: System MUST display pagination controls showing current page, total pages, and navigation buttons
- **FR-009**: System MUST display an empty state message when no issues exist or match current filters
- **FR-010**: System MUST display each row with action buttons for Edit and Delete

**Create Issue**

- **FR-011**: System MUST provide a "New Issue" button that opens a modal dialog with create form
- **FR-012**: Create form MUST include fields: Title (text input), Description (textarea), Site (text input), Severity (dropdown), Status (dropdown)
- **FR-013**: Create form MUST validate all fields are required before submission
- **FR-014**: Create form MUST restrict Severity dropdown to: minor, major, critical
- **FR-015**: Create form MUST restrict Status dropdown to: open, in_progress, resolved
- **FR-016**: Create form MUST display inline validation errors for invalid fields
- **FR-017**: System MUST close modal and update issue list on successful creation without page refresh

**Edit Issue**

- **FR-018**: Edit button on each row MUST open a modal dialog with form pre-populated with current values
- **FR-019**: Edit form MUST use same fields and validation as create form
- **FR-020**: System MUST close modal and update issue list on successful save without page refresh

**Delete Issue**

- **FR-021**: Delete button on each row MUST display a confirmation dialog before deletion
- **FR-022**: Confirmation dialog MUST include Cancel and Confirm buttons
- **FR-023**: System MUST remove issue from list on successful deletion without page refresh

**Search**

- **FR-024**: System MUST provide a search input field for searching issue titles
- **FR-025**: System MUST debounce search input (wait 300ms after last keystroke before executing)
- **FR-026**: System MUST apply search as filter on issue list, combining with other active filters
- **FR-027**: System MUST reset pagination to page 1 when search term changes

**Filters**

- **FR-028**: System MUST provide a Status filter dropdown with options: All Statuses, Open, In Progress, Resolved
- **FR-029**: System MUST provide a Severity filter dropdown with options: All Severities, Minor, Major, Critical
- **FR-030**: System MUST apply filters immediately on selection (no separate Apply button)
- **FR-031**: System MUST combine multiple filters with AND logic
- **FR-032**: System MUST reset pagination to page 1 when any filter changes

**Dashboard**

- **FR-033**: System MUST display issue counts grouped by status (Open, In Progress, Resolved)
- **FR-034**: System MUST display issue counts grouped by severity (Minor, Major, Critical)
- **FR-035**: Dashboard counts MUST be displayed in card components with count and label
- **FR-036**: Dashboard MUST refresh counts when issue list data changes

**CSV Import**

- **FR-037**: System MUST provide an "Import CSV" button that opens a file selection dialog
- **FR-038**: System MUST display upload progress/loading state during import
- **FR-039**: System MUST display success message with count of imported issues
- **FR-040**: System MUST display error message with row-level validation failures if import fails
- **FR-041**: System MUST refresh issue list after successful import

**Error Handling**

- **FR-042**: System MUST display user-friendly error messages for API failures
- **FR-043**: System MUST NOT expose technical error details, stack traces, or API internals to users
- **FR-044**: System MUST provide retry capability for failed operations where appropriate

**Responsive Design**

- **FR-045**: System MUST adapt layout for desktop, tablet, and mobile viewports
- **FR-046**: Table MUST be horizontally scrollable on smaller screens if needed
- **FR-047**: Modal dialogs MUST be appropriately sized for current viewport

### Key Entities

- **Issue** (displayed/manipulated via UI): Represents a clinical trial protocol deviation or operational problem
  - Title: Displayed in table, edited in form
  - Description: Shown in edit/create form only (not in table)
  - Site: Displayed in table column
  - Severity: Displayed as color-coded badge, selected via dropdown
  - Status: Displayed as color-coded badge, selected via dropdown
  - Created At: Displayed in table, formatted for readability
  - Updated At: Not displayed in table (available in detail view if implemented)

- **Dashboard Aggregation** (displayed in cards): Summary counts for operational visibility
  - Status counts: Open, In Progress, Resolved
  - Severity counts: Minor, Major, Critical

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can view the issue list and see all issues load within 2 seconds of page load
- **SC-002**: Users can create a new issue through the form and see it appear in the list within 1 second of submission
- **SC-003**: Users can edit an existing issue and see changes reflected in the list within 1 second of saving
- **SC-004**: Users can delete an issue and see it removed from the list within 1 second of confirmation
- **SC-005**: Search results update within 500 milliseconds of debounce completion
- **SC-006**: Filter changes update the list within 500 milliseconds of selection
- **SC-007**: Dashboard counts display within 1 second of page load and update after CRUD operations
- **SC-008**: CSV import of 100 valid rows completes with success feedback within 15 seconds
- **SC-009**: All form validation errors display inline without requiring form submission
- **SC-010**: UI is usable on mobile devices with touch interactions working correctly
- **SC-011**: Application loads at public AWS URL and allows basic issue creation
- **SC-012**: No JavaScript console errors during normal usage

## Assumptions

- **API Availability**: Assumes all backend API endpoints from Milestones 1-3 are operational (health, CRUD, search, filter, dashboard, CSV import)
- **No Authentication**: No login required - application is open access (documented limitation for 2-week pilot)
- **Modern Browser**: Assumes users have modern browsers (Chrome, Firefox, Safari, Edge - latest 2 versions)
- **JavaScript Enabled**: Assumes JavaScript is enabled in the browser
- **Network Connectivity**: Assumes stable network connection between browser and API server
- **Default Pagination**: Page size of 20 items unless user-configurable (implementation decision)
- **Single Time Zone**: Created dates displayed in user's local time zone (no time zone conversion logic)
- **English Only**: All UI text in English; no internationalization

## Scope Boundaries

### In Scope

- React SPA with client-side routing (single page)
- shadcn/ui components: Table, Dialog, Form, Input, Select, Card, Button, Pagination
- Tailwind CSS for styling and responsive design
- react-hook-form with Zod for form validation
- lucide-react icons (Plus, Edit, Trash2, Search)
- Issue list with pagination
- Create/Edit/Delete modals
- Search input with debouncing
- Status and Severity filter dropdowns
- Dashboard aggregation cards
- CSV file upload with feedback
- Error handling and loading states
- Responsive layout (desktop, tablet, mobile)
- Local component testing (React Testing Library)

### Out of Scope (Not Implemented)

- User authentication and authorization
- Issue detail view page (separate from edit modal)
- Issue comments or attachments
- Real-time updates via WebSocket
- Dark mode / theme switching
- Keyboard shortcuts
- Drag-and-drop reordering
- Export to CSV (import only)
- Undo/redo for operations
- Offline mode / service workers
- Accessibility audit (WCAG compliance)
- Internationalization (i18n)
- Custom sorting (by title, severity, etc.)
- Date range filtering
- Saved filter presets

## Diagrams

### React Component Hierarchy

```mermaid
graph TD
    A[App] --> B[Header]
    A --> C[MainContent]

    C --> D[Dashboard]
    D --> D1[StatusCards]
    D --> D2[SeverityCards]
    D1 --> D1a["Card (Open)"]
    D1 --> D1b["Card (In Progress)"]
    D1 --> D1c["Card (Resolved)"]
    D2 --> D2a["Card (Minor)"]
    D2 --> D2b["Card (Major)"]
    D2 --> D2c["Card (Critical)"]

    C --> E[IssueSection]
    E --> F[Toolbar]
    F --> F1[SearchInput]
    F --> F2[StatusFilter]
    F --> F3[SeverityFilter]
    F --> F4[NewIssueButton]
    F --> F5[ImportCSVButton]

    E --> G[IssueTable]
    G --> G1["Table (shadcn)"]
    G1 --> G1a[TableHeader]
    G1 --> G1b[TableBody]
    G1b --> G1c["IssueRow (mapped)"]
    G1c --> G1d["ActionButtons"]

    E --> H["Pagination (shadcn)"]

    A --> I[IssueFormDialog]
    I --> I1["Dialog (shadcn)"]
    I1 --> I2[IssueForm]
    I2 --> I3["Form (react-hook-form)"]
    I3 --> I4[TitleInput]
    I3 --> I5[DescriptionTextarea]
    I3 --> I6[SiteInput]
    I3 --> I7["SeveritySelect (shadcn)"]
    I3 --> I8["StatusSelect (shadcn)"]
    I3 --> I9[SubmitButton]

    A --> J[DeleteConfirmDialog]
    J --> J1["AlertDialog (shadcn)"]

    A --> K[CSVImportDialog]
    K --> K1[FileInput]
    K --> K2[UploadProgress]
```

### shadcn Component Usage

```mermaid
graph LR
    subgraph "Layout Components"
        Card["Card"]
    end

    subgraph "Data Display"
        Table["Table"]
        Badge["Badge"]
    end

    subgraph "Form Components"
        Dialog["Dialog"]
        Form["Form (with react-hook-form)"]
        Input["Input"]
        Textarea["Textarea"]
        Select["Select"]
        Button["Button"]
    end

    subgraph "Navigation"
        Pagination["Pagination"]
    end

    subgraph "Feedback"
        AlertDialog["AlertDialog"]
        Toast["Toast (for notifications)"]
    end

    subgraph "Icons (lucide-react)"
        Plus["Plus"]
        Pencil["Pencil"]
        Trash2["Trash2"]
        Search["Search"]
        Upload["Upload"]
    end
```

### Form Validation Flow

```mermaid
sequenceDiagram
    participant User
    participant Form as React Form
    participant Zod as Zod Schema
    participant API as Backend API
    participant List as Issue List

    User->>Form: Fill form fields
    Form->>Zod: Validate on change/blur
    alt Validation fails
        Zod->>Form: Return errors
        Form->>User: Display inline errors
    else Validation passes
        Form->>User: Clear errors
    end

    User->>Form: Click Submit
    Form->>Zod: Validate all fields
    alt Validation fails
        Zod->>Form: Return errors
        Form->>User: Display inline errors
    else Validation passes
        Form->>API: POST/PUT request
        alt API success
            API->>Form: Return created/updated issue
            Form->>List: Trigger list refresh
            Form->>User: Close modal
        else API error
            API->>Form: Return error
            Form->>User: Display error toast
        end
    end
```

### API Call Sequence - Create Issue

```mermaid
sequenceDiagram
    participant User
    participant UI as React UI
    participant State as React State
    participant API as Backend API
    participant DB as Database

    User->>UI: Click "New Issue"
    UI->>UI: Open Dialog modal

    User->>UI: Fill form & submit
    UI->>UI: Zod validates
    UI->>API: POST /issues
    API->>DB: INSERT issue
    DB->>API: Return created issue
    API->>UI: 201 Created + issue data

    UI->>State: Add issue to list
    UI->>UI: Close modal
    UI->>API: GET /issues/dashboard
    API->>UI: Updated counts
    UI->>State: Update dashboard
    UI->>User: Show updated list + dashboard
```

### State Management Flow

```mermaid
graph TD
    A[User Action] --> B{Action Type}

    B -->|Search| C[Update searchTerm]
    B -->|Filter| D[Update filters]
    B -->|Page Change| E[Update currentPage]
    B -->|CRUD| F[API Call]

    C --> G[Reset to page 1]
    D --> G
    G --> H[Fetch Issues API]
    E --> H

    F --> I{Success?}
    I -->|Yes| J[Update local state]
    I -->|No| K[Show error toast]

    J --> L[Refetch dashboard]
    H --> M[Update issue list]
    L --> N[Update dashboard counts]
```

### Responsive Breakpoints

```mermaid
graph LR
    subgraph "Desktop (>1024px)"
        D1[Full table columns]
        D2[Side-by-side dashboard cards]
        D3[Inline toolbar]
    end

    subgraph "Tablet (768-1024px)"
        T1[Reduced columns]
        T2[2-column dashboard grid]
        T3[Wrapped toolbar]
    end

    subgraph "Mobile (<768px)"
        M1[Horizontal scroll table]
        M2[Stacked dashboard cards]
        M3[Stacked toolbar]
        M4[Full-width modals]
    end
```

### CSV Import Flow

```mermaid
sequenceDiagram
    participant User
    participant UI as React UI
    participant API as Backend API

    User->>UI: Click "Import CSV"
    UI->>UI: Open file picker
    User->>UI: Select CSV file

    UI->>UI: Show loading state
    UI->>API: POST /issues/import (multipart)

    alt Validation error
        API->>UI: 400 Bad Request + error details
        UI->>User: Show error dialog with row details
    else Success
        API->>UI: 201 Created + count
        UI->>User: Show success toast
        UI->>API: Refresh issue list
        UI->>API: Refresh dashboard
    end
```

### Error Handling Strategy

```mermaid
flowchart TD
    A[API Error] --> B{Error Type}

    B -->|400 Validation| C[Show inline form errors]
    B -->|404 Not Found| D[Show 'Issue not found' toast]
    B -->|500 Server Error| E[Show generic error toast]
    B -->|Network Error| F[Show 'Connection failed' toast]

    C --> G[User corrects input]
    D --> H[Refresh issue list]
    E --> I[Suggest retry]
    F --> I

    I --> J{Retry?}
    J -->|Yes| K[Re-attempt operation]
    J -->|No| L[User dismisses]
```
