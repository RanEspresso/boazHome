# Feature Specification: Core Issue Data Operations

**Feature Branch**: `002-issue-crud`
**Created**: 2026-01-08
**Status**: Draft
**Input**: User description: "Milestone 2: Core Issue Data Operations - Implement complete CRUD lifecycle for issues with data validation and consistency"

## User Scenarios & Testing *(mandatory)*

<!--
  IMPORTANT: User stories should be PRIORITIZED as user journeys ordered by importance.
  Each user story/journey must be INDEPENDENTLY TESTABLE - meaning if you implement just ONE of them,
  you should still have a viable MVP (Minimum Viable Product) that delivers value.
  
  Assign priorities (P1, P2, P3, etc.) to each story, where P1 is the most critical.
  Think of each story as a standalone slice of functionality that can be:
  - Developed independently
  - Tested independently
  - Deployed independently
  - Demonstrated to users independently
-->

### User Story 1 - Create New Issue (Priority: P1)

A trial coordinator visits a clinical trial site and discovers a protocol deviation. They need to immediately document this issue with all relevant details including title, description, site location, severity level, and current status.

**Why this priority**: This is the most critical operation - without the ability to create issues, the entire system is non-functional. This represents the primary value proposition of the issue tracking system.

**Independent Test**: Can be fully tested by submitting issue data through the API and verifying the issue is stored in the database with all fields intact, delivering immediate value of issue documentation.

**Acceptance Scenarios**:

1. **Given** no issues exist in the system, **When** coordinator submits a new issue with title "Missing informed consent signature", description "Subject 102 consent form lacks witness signature", site "Boston General Hospital", severity "critical", and status "open", **Then** the system stores the issue, assigns a unique ID, sets created_at and updated_at timestamps, and returns the complete issue record
2. **Given** the system is ready to accept issues, **When** coordinator attempts to create an issue without a required field (e.g., missing title), **Then** the system rejects the request with a clear validation error message indicating which field is missing
3. **Given** the system is ready, **When** coordinator submits an issue with invalid severity value "super-urgent" (not in enum), **Then** the system rejects the request with an error message listing allowed severity values: minor, major, critical

---

### User Story 2 - View Issue Details (Priority: P1)

A trial coordinator needs to review the full details of a previously documented issue to understand the current situation, what was reported, and when it occurred.

**Why this priority**: Reading issue details is essential for any follow-up action. Without this capability, created issues cannot be accessed or reviewed, making the create operation pointless.

**Independent Test**: Can be fully tested by retrieving a specific issue by ID and verifying all fields match what was originally stored, delivering immediate value of issue access.

**Acceptance Scenarios**:

1. **Given** an issue exists with ID 5, **When** coordinator requests issue details for ID 5, **Then** the system returns the complete issue record with all fields (title, description, site, severity, status, created_at, updated_at)
2. **Given** no issue exists with ID 999, **When** coordinator requests issue details for ID 999, **Then** the system returns a 404 error with message "Issue not found"

---

### User Story 3 - View All Issues (Priority: P1)

A trial coordinator needs to see a list of all documented issues across all sites to get an overview of the current situation and prioritize their work.

**Why this priority**: Listing issues provides context and allows coordinators to understand the full scope of problems. Without pagination support, the system would fail when issue count grows beyond manageable display limits.

**Independent Test**: Can be fully tested by retrieving a paginated list of issues sorted by creation date, delivering immediate value of issue discovery and overview.

**Acceptance Scenarios**:

1. **Given** 5 issues exist in the system, **When** coordinator requests the issue list without pagination parameters, **Then** the system returns all 5 issues sorted by created_at in descending order (newest first)
2. **Given** 50 issues exist in the system, **When** coordinator requests page 1 with 20 issues per page, **Then** the system returns issues 1-20 with pagination metadata (total count, current page, total pages)
3. **Given** 50 issues exist, **When** coordinator requests page 3 with 20 issues per page, **Then** the system returns issues 41-50 (the last 10 issues)
4. **Given** issues were created at different times, **When** coordinator requests the issue list, **Then** issues are sorted by created_at in descending order (most recent first)

---

### User Story 4 - Update Existing Issue (Priority: P2)

A trial coordinator needs to modify an issue's details when new information becomes available or the situation changes (e.g., severity escalates, status changes from open to in_progress, additional description details added).

**Why this priority**: Update capability is important for tracking issue evolution but can be delayed if needed - coordinators could work around this by creating new issues temporarily. However, it's essential for production use.

**Independent Test**: Can be fully tested by modifying an existing issue's fields and verifying the changes persist and updated_at timestamp changes, delivering value of issue status tracking.

**Acceptance Scenarios**:

1. **Given** an issue exists with status "open", **When** coordinator updates the status to "in_progress", **Then** the system saves the new status, updates the updated_at timestamp, and returns the updated issue record
2. **Given** an issue exists with severity "minor", **When** coordinator updates the severity to "critical" and adds new description details, **Then** both fields are updated and updated_at timestamp reflects the modification time
3. **Given** an issue exists, **When** coordinator attempts to update the status to an invalid value "completed" (not in enum: open, in_progress, resolved), **Then** the system rejects the update with a validation error listing allowed status values
4. **Given** two coordinators are viewing the same issue, **When** both attempt to update it simultaneously, **Then** the system prevents data corruption and ensures one update succeeds while the other receives appropriate feedback

---

### User Story 5 - Delete Issue (Priority: P3)

A trial coordinator needs to permanently remove an issue that was created by mistake or is no longer relevant (e.g., duplicate entry, test data, or incorrectly documented).

**Why this priority**: Deletion is useful for data hygiene but least critical - coordinators could work around missing delete functionality by marking issues with a special status. Important for production but not MVP-blocking.

**Independent Test**: Can be fully tested by deleting an issue and verifying subsequent read attempts return 404, delivering value of data cleanup capability.

**Acceptance Scenarios**:

1. **Given** an issue exists with ID 10, **When** coordinator deletes issue ID 10, **Then** the system permanently removes the issue and returns success confirmation
2. **Given** an issue was deleted (ID 10), **When** coordinator attempts to retrieve issue ID 10, **Then** the system returns 404 error with message "Issue not found"
3. **Given** no issue exists with ID 999, **When** coordinator attempts to delete issue ID 999, **Then** the system returns 404 error with message "Issue not found"
4. **Given** an issue is deleted, **When** coordinator requests the issue list, **Then** the deleted issue does not appear in the results

---

### Edge Cases

- **Concurrent writes**: What happens when two coordinators update the same issue simultaneously? System must prevent data corruption through database-level locking or optimistic concurrency control
- **Pagination boundaries**: How does system handle requests for page numbers beyond available data (e.g., requesting page 10 when only 2 pages exist)? Should return empty result set with pagination metadata
- **Very long text fields**: How does system handle issues with extremely long titles (>1000 characters) or descriptions (>10000 characters)? Database schema should enforce reasonable limits
- **Special characters**: How does system handle titles/descriptions containing quotes, newlines, Unicode characters, or SQL-sensitive characters? Must properly escape and store all valid UTF-8 text
- **Timestamp precision**: What happens when multiple issues are created within the same millisecond? Database timestamps should have sufficient precision (microsecond level)
- **Empty pagination**: What happens when requesting issues from an empty database? Should return empty array with pagination metadata showing total: 0

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow users to create a new issue by providing title, description, site, severity, and status
- **FR-002**: System MUST validate all required fields (title, description, site, severity, status) are present before creating an issue
- **FR-003**: System MUST enforce severity enum values: "minor", "major", "critical" - rejecting any other values
- **FR-004**: System MUST enforce status enum values: "open", "in_progress", "resolved" - rejecting any other values
- **FR-005**: System MUST automatically set created_at timestamp when an issue is created
- **FR-006**: System MUST automatically set updated_at timestamp when an issue is created or modified
- **FR-007**: System MUST assign a unique identifier to each issue upon creation
- **FR-008**: System MUST allow users to retrieve a single issue by its unique identifier
- **FR-009**: System MUST return 404 error when requesting a non-existent issue ID
- **FR-010**: System MUST allow users to retrieve a paginated list of all issues
- **FR-011**: System MUST sort issue list by created_at timestamp in descending order (newest first) by default
- **FR-012**: System MUST support pagination with configurable page size and page number
- **FR-013**: System MUST include pagination metadata in list responses (total count, current page, page size, total pages)
- **FR-014**: System MUST allow users to update any field of an existing issue (title, description, site, severity, status)
- **FR-015**: System MUST validate updated field values against the same rules as creation (enum constraints, required fields)
- **FR-016**: System MUST update the updated_at timestamp whenever an issue is modified
- **FR-017**: System MUST prevent data corruption when multiple users update the same issue concurrently
- **FR-018**: System MUST allow users to permanently delete an issue
- **FR-019**: System MUST return 404 error when attempting to delete a non-existent issue
- **FR-020**: System MUST ensure deleted issues do not appear in subsequent list or retrieve operations
- **FR-021**: System MUST return consistent JSON structure for all API responses
- **FR-022**: System MUST return clear, user-friendly error messages for validation failures
- **FR-023**: System MUST never expose database connection strings, credentials, or internal error details in API responses

### Key Entities *(include if feature involves data)*

- **Issue**: Represents a clinical trial protocol deviation or operational problem discovered during site visits
  - **Unique identifier**: System-assigned, immutable, used for all retrieve/update/delete operations
  - **Title**: Brief summary of the issue (required, string, reasonable length limit)
  - **Description**: Detailed explanation of what was observed (required, string, supports longer text)
  - **Site**: Location where issue was discovered (required, string, represents hospital/clinic name)
  - **Severity**: Impact level of the issue (required, enum: minor, major, critical)
  - **Status**: Current lifecycle state of the issue (required, enum: open, in_progress, resolved)
  - **Created At**: Timestamp when issue was first documented (auto-generated, immutable)
  - **Updated At**: Timestamp when issue was last modified (auto-generated, updates on any change)
  - **Relationships**: None in this milestone (future: may relate to sites, users, audit logs)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can create a new issue and receive confirmation with unique ID in under 2 seconds
- **SC-002**: Users can retrieve an existing issue by ID and see all details in under 1 second
- **SC-003**: Users can view a paginated list of 100 issues in under 2 seconds
- **SC-004**: Users can update an issue's status or severity and see changes reflected immediately in under 2 seconds
- **SC-005**: Users can delete an issue and confirm it no longer appears in the system in under 2 seconds
- **SC-006**: System rejects invalid input (wrong enum values, missing required fields) with clear error messages within 500ms
- **SC-007**: Pagination works correctly with no off-by-one errors when testing boundary conditions (first page, last page, page beyond last)
- **SC-008**: Concurrent updates to the same issue do not produce data corruption (verified through concurrent write tests)
- **SC-009**: All CRUD operations work correctly against both local PostgreSQL and AWS RDS without code changes
- **SC-010**: Data persists across application restarts (create issue, restart app, verify issue still exists)

## Assumptions *(optional)*

- **Database Connection**: Assumes the database connection pool from Milestone 1 is operational and provides reliable access to PostgreSQL
- **No Authentication**: Assumes no user authentication or authorization - any client can perform any operation (documented limitation for 2-week pilot)
- **Single Region Deployment**: Assumes all users access the same database instance with no geographic distribution requirements
- **English Language Only**: Assumes all text input (titles, descriptions, site names) will be in English with standard UTF-8 character encoding
- **No File Attachments**: Assumes issues are documented through text only - no photo uploads, PDF attachments, or other media
- **No Audit History**: Assumes update operations overwrite previous values without maintaining historical record of changes
- **No Soft Deletes**: Assumes permanent deletion is acceptable - no requirement to recover deleted issues or maintain deletion audit trail
- **Default Pagination Limits**: Assumes reasonable default pagination size (e.g., 20 items per page) if client doesn't specify
- **Maximum Text Lengths**: Assumes reasonable limits for text fields (title: 500 characters, description: 10,000 characters, site: 200 characters) to prevent abuse
- **Optimistic Concurrency**: Assumes concurrent write conflicts are rare (2 users, 2 weeks) and simple last-write-wins strategy is acceptable if database-level row locking is complex

## Scope Boundaries *(optional)*

### In Scope

- Complete CRUD API endpoints for issues (create, read, read list, update, delete)
- Field validation (required fields, enum constraints, reasonable length limits)
- Automatic timestamp management (created_at, updated_at)
- Pagination support with configurable page size
- Default sorting by creation date (newest first)
- Error handling with structured JSON responses
- Concurrent write protection (basic database-level handling)
- Local testing with PostgreSQL (Docker or local install)
- AWS RDS deployment testing

### Out of Scope (Deferred to Later Milestones)

- Full-text search (Milestone 3)
- Filtering by status or severity (Milestone 3)
- Dashboard aggregations (Milestone 3)
- CSV import/export (Milestone 3)
- User authentication and authorization (out of scope for pilot)
- User interface / frontend components (Milestone 4)
- Issue history / audit trail
- Issue comments or attachments
- Email notifications
- Batch operations (bulk update, bulk delete)
- Custom sorting options (by title, by severity, etc.)
- Advanced pagination (cursor-based, offset-based alternatives)

## Diagrams

### Database Schema

```mermaid
erDiagram
    ISSUES {
        uuid id PK "Unique identifier (auto-generated)"
        varchar(500) title "Brief summary (required)"
        text description "Detailed explanation (required)"
        varchar(200) site "Hospital/clinic location (required)"
        enum severity "minor, major, critical (required)"
        enum status "open, in_progress, resolved (required)"
        timestamp created_at "Auto-set on creation (immutable)"
        timestamp updated_at "Auto-updated on modification"
    }
```

### CRUD Operation Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Validation
    participant Database

    Note over Client,Database: CREATE Issue
    Client->>API: POST /issues {title, description, site, severity, status}
    API->>Validation: Validate required fields & enums
    alt Validation fails
        Validation->>API: Validation error
        API->>Client: 400 Bad Request {error message}
    else Validation succeeds
        Validation->>Database: INSERT issue with timestamps
        Database->>Database: Generate UUID, set created_at, updated_at
        Database->>API: Return created issue with ID
        API->>Client: 201 Created {full issue object}
    end

    Note over Client,Database: READ Issue
    Client->>API: GET /issues/:id
    API->>Database: SELECT issue WHERE id = :id
    alt Issue not found
        Database->>API: No rows
        API->>Client: 404 Not Found {error message}
    else Issue found
        Database->>API: Issue record
        API->>Client: 200 OK {full issue object}
    end

    Note over Client,Database: UPDATE Issue
    Client->>API: PUT /issues/:id {updated fields}
    API->>Validation: Validate updated field values
    alt Validation fails
        Validation->>API: Validation error
        API->>Client: 400 Bad Request {error message}
    else Validation succeeds
        Validation->>Database: UPDATE issue SET fields WHERE id = :id
        Database->>Database: Auto-update updated_at timestamp
        alt Issue not found
            Database->>API: 0 rows affected
            API->>Client: 404 Not Found {error message}
        else Update successful
            Database->>API: Return updated issue
            API->>Client: 200 OK {full issue object}
        end
    end

    Note over Client,Database: DELETE Issue
    Client->>API: DELETE /issues/:id
    API->>Database: DELETE FROM issues WHERE id = :id
    alt Issue not found
        Database->>API: 0 rows affected
        API->>Client: 404 Not Found {error message}
    else Delete successful
        Database->>API: 1 row deleted
        API->>Client: 204 No Content
    end

    Note over Client,Database: LIST Issues (Paginated)
    Client->>API: GET /issues?page=1&pageSize=20
    API->>Database: SELECT * FROM issues ORDER BY created_at DESC LIMIT 20 OFFSET 0
    Database->>Database: Count total issues for metadata
    Database->>API: Issue array + total count
    API->>Client: 200 OK {issues: [...], pagination: {total, page, pageSize, totalPages}}
```

### Status and Severity State Machine

```mermaid
stateDiagram-v2
    [*] --> open: Issue created
    open --> in_progress: Investigation started
    in_progress --> open: Investigation paused/reopened
    in_progress --> resolved: Issue fixed/closed
    resolved --> open: Issue reopened
    resolved --> [*]: Issue archived/deleted

    note right of open
        Initial state for new issues
        Awaiting investigation
    end note

    note right of in_progress
        Active work in progress
        Coordinator addressing issue
    end note

    note right of resolved
        Issue closed
        No further action needed
    end note
```

```mermaid
stateDiagram-v2
    direction LR

    [*] --> minor: Low impact issue
    [*] --> major: Moderate impact
    [*] --> critical: High impact / urgent

    minor --> major: Severity escalated
    minor --> critical: Severity escalated
    major --> critical: Severity escalated
    major --> minor: Severity downgraded
    critical --> major: Severity downgraded
    critical --> minor: Severity downgraded

    note left of minor
        Examples: Missing signature
        Typo in documentation
    end note

    note left of major
        Examples: Protocol deviation
        Equipment malfunction
    end note

    note left of critical
        Examples: Patient safety risk
        Regulatory violation
    end note
```

### API Response Schema

```mermaid
graph TD
    A[API Response] --> B{Status Code}
    B -->|2xx Success| C[Success Response]
    B -->|4xx Client Error| D[Error Response]
    B -->|5xx Server Error| E[Error Response]

    C --> C1[Single Issue Object]
    C --> C2[Issue List with Pagination]
    C --> C3[Empty Success 204]

    C1 --> C1A[id: uuid]
    C1 --> C1B[title: string]
    C1 --> C1C[description: string]
    C1 --> C1D[site: string]
    C1 --> C1E[severity: enum]
    C1 --> C1F[status: enum]
    C1 --> C1G[created_at: timestamp]
    C1 --> C1H[updated_at: timestamp]

    C2 --> C2A[issues: array of issue objects]
    C2 --> C2B[pagination object]
    C2B --> C2B1[total: number]
    C2B --> C2B2[page: number]
    C2B --> C2B3[pageSize: number]
    C2B --> C2B4[totalPages: number]

    D --> D1[error message: string]
    D --> D2[details: array]
    D2 --> D2A[field: string]
    D2 --> D2B[message: string]

    E --> E1[error message: string]
    E --> E2[NO sensitive details]
```
