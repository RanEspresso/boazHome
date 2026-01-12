# Feature Specification: Search, Filtering & Analytics

**Feature Branch**: `003-search-filter-analytics`
**Created**: 2026-01-08
**Status**: Draft
**Input**: User description: "Milestone 3: Search, Filtering & Analytics - Enable users to find issues through natural language search and categorical filtering; provide aggregate insights"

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

### User Story 1 - Search Issues by Title (Priority: P1)

A trial coordinator needs to quickly find specific issues without scrolling through a long list. They remember part of the issue title (e.g., "consent" or "blood pressure") and want to type a search term to instantly see matching issues.

**Why this priority**: Search is the primary discovery mechanism. Without it, coordinators must manually scan paginated lists to find issues, which becomes unusable as the issue count grows beyond 20-30 items.

**Independent Test**: Can be fully tested by entering a search term and verifying only issues with matching title text are returned, delivering immediate value of issue discovery.

**Acceptance Scenarios**:

1. **Given** issues exist with titles "Missing consent signature", "Lab results delayed", and "Blood pressure reading error", **When** coordinator searches for "consent", **Then** only "Missing consent signature" appears in results
2. **Given** issues exist with various titles, **When** coordinator searches for "blood", **Then** issues containing "blood" anywhere in the title are returned (partial word match)
3. **Given** issues exist, **When** coordinator searches for "missing signature", **Then** issues containing both words in the title are returned (phrase search)
4. **Given** issues exist, **When** coordinator searches for a term that matches no titles, **Then** an empty result set is returned with a message indicating no matches found
5. **Given** coordinator has entered a search term, **When** coordinator clears the search box, **Then** the full paginated list of all issues is restored

---

### User Story 2 - Filter Issues by Status (Priority: P1)

A trial coordinator wants to focus on issues that need attention. They want to filter the issue list to show only issues with a specific status (open, in_progress, or resolved) to prioritize their work.

**Why this priority**: Status filtering is essential for workflow management. Coordinators need to focus on actionable items (open) or track work in progress without wading through resolved issues.

**Independent Test**: Can be fully tested by selecting a status filter and verifying only issues with that status appear in results, delivering immediate value of workflow focus.

**Acceptance Scenarios**:

1. **Given** issues exist with status "open", "in_progress", and "resolved", **When** coordinator selects "open" filter, **Then** only issues with status "open" are displayed
2. **Given** issues exist with various statuses, **When** coordinator selects "in_progress" filter, **Then** only issues with status "in_progress" are displayed
3. **Given** a status filter is active, **When** coordinator clears the filter (selects "all"), **Then** all issues are displayed regardless of status
4. **Given** no issues exist with status "resolved", **When** coordinator selects "resolved" filter, **Then** an empty result set is returned

---

### User Story 3 - Filter Issues by Severity (Priority: P1)

A trial coordinator needs to prioritize critical issues first. They want to filter the issue list by severity level (minor, major, critical) to ensure high-impact issues are addressed promptly.

**Why this priority**: Severity filtering enables risk-based prioritization. Critical issues may require immediate escalation, while minor issues can wait.

**Independent Test**: Can be fully tested by selecting a severity filter and verifying only issues with that severity appear in results, delivering immediate value of risk prioritization.

**Acceptance Scenarios**:

1. **Given** issues exist with severity "minor", "major", and "critical", **When** coordinator selects "critical" filter, **Then** only issues with severity "critical" are displayed
2. **Given** issues exist with various severities, **When** coordinator selects "major" filter, **Then** only issues with severity "major" are displayed
3. **Given** a severity filter is active, **When** coordinator clears the filter (selects "all"), **Then** all issues are displayed regardless of severity

---

### User Story 4 - Combine Multiple Filters (Priority: P2)

A trial coordinator wants to narrow down results using multiple criteria simultaneously. For example, they want to see all "critical" issues that are "open" or search for "consent" among "open" issues only.

**Why this priority**: Combined filtering significantly improves discovery for larger datasets but requires the individual filters to work first. This is a natural extension of the P1 filter stories.

**Independent Test**: Can be fully tested by applying multiple filters and verifying results match all criteria, delivering value of precise issue discovery.

**Acceptance Scenarios**:

1. **Given** issues exist with various status and severity combinations, **When** coordinator selects status "open" AND severity "critical", **Then** only issues matching BOTH criteria are displayed
2. **Given** coordinator has applied a search term "consent", **When** coordinator also applies status filter "open", **Then** only issues matching the search term AND having status "open" are displayed
3. **Given** multiple filters are active, **When** coordinator clears one filter, **Then** remaining filters still apply
4. **Given** combined filters produce zero results, **When** coordinator views the list, **Then** an appropriate "no matching issues" message is displayed

---

### User Story 5 - View Dashboard Aggregations (Priority: P2)

A trial coordinator or manager wants a quick overview of the issue landscape. They need to see counts of issues grouped by status and by severity to understand the current workload and risk distribution at a glance.

**Why this priority**: Dashboard provides strategic visibility. While individual issue operations are more critical for daily work, aggregations help coordinators and managers make informed decisions about resource allocation.

**Independent Test**: Can be fully tested by verifying dashboard counts match the actual database totals for each status and severity category, delivering value of operational visibility.

**Acceptance Scenarios**:

1. **Given** the database contains 10 open, 5 in_progress, and 3 resolved issues, **When** coordinator views the dashboard, **Then** status counts show Open: 10, In Progress: 5, Resolved: 3
2. **Given** the database contains 4 minor, 8 major, and 6 critical issues, **When** coordinator views the dashboard, **Then** severity counts show Minor: 4, Major: 8, Critical: 6
3. **Given** an issue is created, updated, or deleted, **When** coordinator refreshes or views the dashboard, **Then** the counts reflect the current database state
4. **Given** the database is empty, **When** coordinator views the dashboard, **Then** all counts display 0

---

### User Story 6 - Import Issues from CSV (Priority: P3)

A trial coordinator receives a batch of issues from an external system or spreadsheet and needs to bulk import them into the system. They upload a CSV file with headers matching the issue schema, and all valid rows are inserted.

**Why this priority**: CSV import is valuable for initial data migration and batch operations but is not required for daily workflow. The system is fully functional for manual issue entry without this capability.

**Independent Test**: Can be fully tested by uploading a valid CSV file and verifying all rows appear as issues in the database, delivering value of bulk data entry.

**Acceptance Scenarios**:

1. **Given** a CSV file with headers "title,description,site,severity,status" and 5 valid rows, **When** coordinator uploads the file, **Then** 5 issues are created in the database with matching field values
2. **Given** a CSV file with 10 rows where 2 have invalid severity values, **When** coordinator attempts import, **Then** the import is rejected entirely with an error summary listing the invalid rows and reasons
3. **Given** a CSV file with missing required fields (e.g., missing title column), **When** coordinator attempts import, **Then** the import is rejected with an error indicating the missing column
4. **Given** a valid CSV file, **When** coordinator uploads and import succeeds, **Then** a success message indicates the number of issues created
5. **Given** an empty CSV file (headers only, no data rows), **When** coordinator attempts import, **Then** the system reports zero issues created (not an error)

---

### Edge Cases

- **Empty search query**: What happens when coordinator submits an empty search? System should return all issues (equivalent to no search filter)
- **Search with special characters**: How does system handle search terms containing quotes, apostrophes, or SQL-sensitive characters? Must properly escape and search without errors
- **Very long search queries**: How does system handle extremely long search terms (>500 characters)? Should truncate or reject with appropriate message
- **Filter with no matching results**: When filters produce zero results, display friendly message (not error)
- **Concurrent dashboard updates**: If multiple users create issues simultaneously, dashboard counts should remain consistent (no race conditions causing incorrect totals)
- **CSV with duplicate issues**: If CSV contains rows that duplicate existing issues (same title), should they be inserted as new issues or rejected? Assumption: Insert as new (no duplicate detection)
- **CSV encoding**: System should handle UTF-8 encoded CSV files with international characters
- **Large CSV files**: What is the maximum number of rows for CSV import? Assumption: 1000 rows maximum to prevent timeout and memory issues
- **Search across deleted issues**: Search must never return deleted issues (already handled by hard delete from Milestone 2)

## Requirements *(mandatory)*

### Functional Requirements

**Search Requirements**

- **FR-001**: System MUST allow users to search issues by entering text that matches against issue titles
- **FR-002**: System MUST support partial word matching (searching "blood" finds "Blood pressure error")
- **FR-003**: System MUST support multi-word phrase searches (searching "missing consent" finds issues containing both words)
- **FR-004**: System MUST return results sorted by relevance when a search term is provided
- **FR-005**: System MUST combine search with active filters (search within filtered results)
- **FR-006**: System MUST handle empty search queries by returning all issues (unfiltered by search)
- **FR-007**: System MUST escape special characters in search input to prevent query errors

**Filter Requirements**

- **FR-008**: System MUST allow filtering issues by status (open, in_progress, resolved)
- **FR-009**: System MUST allow filtering issues by severity (minor, major, critical)
- **FR-010**: System MUST support combining status and severity filters simultaneously (AND logic)
- **FR-011**: System MUST preserve pagination when filters are applied
- **FR-012**: System MUST allow clearing individual filters or all filters at once

**Dashboard Requirements**

- **FR-013**: System MUST display count of issues grouped by status (open, in_progress, resolved)
- **FR-014**: System MUST display count of issues grouped by severity (minor, major, critical)
- **FR-015**: Dashboard counts MUST reflect current database state (updated on page load or refresh)
- **FR-016**: Dashboard MUST handle empty database gracefully (display zeros, not errors)

**CSV Import Requirements**

- **FR-017**: System MUST accept CSV file uploads with headers: title, description, site, severity, status
- **FR-018**: System MUST validate ALL rows in CSV before inserting any (all-or-nothing transaction)
- **FR-019**: System MUST reject CSV import if any row fails validation, with error summary listing row numbers and reasons
- **FR-020**: System MUST enforce the same field validation rules as single-issue creation (required fields, enum constraints)
- **FR-021**: System MUST return success message with count of imported issues on successful import
- **FR-022**: System MUST set created_at and updated_at timestamps automatically for imported issues
- **FR-023**: System MUST limit CSV import to 1000 rows maximum per file
- **FR-024**: System MUST support UTF-8 encoded CSV files

**API Requirements**

- **FR-025**: Search, filter, and pagination parameters MUST be combinable in a single API request
- **FR-026**: Dashboard aggregation endpoint MUST return counts in a single API call
- **FR-027**: CSV import endpoint MUST accept multipart/form-data file uploads
- **FR-028**: All endpoints MUST return consistent JSON error structures for validation failures

### Key Entities *(include if feature involves data)*

- **Issue** (existing from Milestone 2): No schema changes required. Full-text search indexes will be added to the existing issues table.
  - **Searchable fields**: title (per constitution mandate; description searchable as future enhancement)
  - **Filterable fields**: status (enum), severity (enum)
  - **Aggregatable fields**: status, severity (for GROUP BY counts)

- **Search Index** (new database object): Full-text search index on issues.title using PostgreSQL GIN index with tsvector column for efficient text search.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can find a specific issue by searching a keyword and see results in under 1 second
- **SC-002**: Filtering by status or severity produces results in under 500 milliseconds
- **SC-003**: Combined search and filter operations complete in under 1 second
- **SC-004**: Dashboard aggregation counts display within 500 milliseconds of page load
- **SC-005**: CSV import of 100 valid rows completes in under 10 seconds
- **SC-006**: CSV validation errors clearly identify which rows failed and why
- **SC-007**: Search handles 100 concurrent requests without degradation on AWS RDS
- **SC-008**: All search, filter, and dashboard operations work correctly against both local PostgreSQL and AWS RDS without code changes
- **SC-009**: Partial word searches return relevant results (e.g., "consent" matches "informed consent form")
- **SC-010**: Dashboard counts are accurate after create, update, and delete operations

## Assumptions *(optional)*

- **Search Scope**: Per assignment specification, full-text search targets the `title` field only. Extending to `description` field is documented as a future enhancement task (see Future Enhancement Tasks section).
- **Search Ranking**: Results are ranked by PostgreSQL's default ts_rank function. Custom relevance scoring is out of scope.
- **No Search History**: The system does not track or suggest previous search queries.
- **Filter Defaults**: When no filters are selected, all issues are shown (equivalent to "all statuses" and "all severities").
- **Dashboard Scope**: Dashboard shows aggregations for ALL issues in the system, not filtered by user or date range.
- **CSV Format**: CSV files must use comma delimiter, UTF-8 encoding, and include header row. No support for other delimiters (semicolon, tab) or encodings.
- **CSV Size Limit**: Maximum 1000 rows per CSV file to prevent memory issues and ensure reasonable import times.
- **No Duplicate Detection**: CSV import creates new issues even if identical titles exist. Deduplication is out of scope.
- **Transaction Semantics**: CSV import is all-or-nothing. If any row fails validation, no rows are inserted.
- **Timestamp Handling in CSV**: created_at and updated_at are not parsed from CSV; they are auto-generated at import time.
- **No Export**: CSV export functionality is not included in this milestone.

## Scope Boundaries *(optional)*

### In Scope

- Full-text search on issue titles using PostgreSQL FTS
- Status filter (open, in_progress, resolved)
- Severity filter (minor, major, critical)
- Combined search + filter functionality
- Dashboard counts by status and severity
- CSV import with validation
- API endpoints for all above features
- Local and AWS deployment testing

### Out of Scope (Deferred to Later Milestones or Future Work)

- Date range filtering (e.g., issues created this week)
- Site filtering (filter by hospital/clinic location)
- Custom sorting options (by title alphabetically, by severity)
- Saved searches or filter presets
- CSV export functionality
- Real-time dashboard updates (WebSocket push)
- Search suggestions or autocomplete
- Fuzzy matching / typo tolerance
- User interface (deferred to Milestone 4)
- Search analytics (tracking popular searches)

### Future Enhancement Tasks

The following task is documented for post-assignment implementation:

**TASK: Extend search to include description field**
- **Priority**: Post-MVP enhancement (after assignment submission)
- **Rationale**: Assignment specifies title-only search, but production use would benefit from searching descriptions
- **Implementation notes**:
  - Add `description` to the tsvector column or create separate tsvector for description
  - Update GIN index to cover both fields
  - Optionally weight title matches higher than description matches using `setweight()`
  - API contract unchanged (same `q` parameter searches both fields)
- **Acceptance criteria**: Search for "consent form" returns issues where the phrase appears in title OR description

## Diagrams

### Full-Text Search Architecture

```mermaid
graph LR
    A[Search Request] --> B[API Endpoint]
    B --> C{Parse Query}
    C --> D[Build tsquery]
    D --> E[PostgreSQL FTS]
    E --> F[GIN Index on issues.title]
    F --> G[Ranked Results]
    G --> H[JSON Response]

    subgraph PostgreSQL
        E
        F
    end
```

### Filter Combination Logic

```mermaid
flowchart TD
    A[User Request] --> B{Has Search Term?}
    B -->|Yes| C[Add FTS WHERE clause]
    B -->|No| D{Has Status Filter?}
    C --> D
    D -->|Yes| E[Add status = ? clause]
    D -->|No| F{Has Severity Filter?}
    E --> F
    F -->|Yes| G[Add severity = ? clause]
    F -->|No| H[Execute Query]
    G --> H
    H --> I[Apply Pagination]
    I --> J[Return Results]

    style C fill:#e1f5fe
    style E fill:#e8f5e9
    style G fill:#fff3e0
```

### CSV Import Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Validator
    participant Database

    Client->>API: POST /issues/import (multipart/form-data)
    API->>API: Parse CSV file
    API->>Validator: Validate headers

    alt Invalid headers
        Validator->>API: Header error
        API->>Client: 400 Bad Request (missing columns)
    else Valid headers
        loop Each Row
            API->>Validator: Validate row data
            Validator->>Validator: Check required fields, enums
        end

        alt Any row invalid
            Validator->>API: Validation errors (row numbers + reasons)
            API->>Client: 400 Bad Request (error summary)
        else All rows valid
            API->>Database: BEGIN TRANSACTION
            Database->>Database: INSERT all rows
            Database->>API: COMMIT
            API->>Client: 201 Created (count: N)
        end
    end
```

### Dashboard Aggregation Queries

```mermaid
graph TD
    A[Dashboard Request] --> B[API Endpoint]
    B --> C[Execute Status COUNT]
    B --> D[Execute Severity COUNT]
    C --> E["SELECT status, COUNT(*)<br/>FROM issues<br/>GROUP BY status"]
    D --> F["SELECT severity, COUNT(*)<br/>FROM issues<br/>GROUP BY severity"]
    E --> G[Combine Results]
    F --> G
    G --> H[JSON Response]

    subgraph Parallel Queries
        C
        D
    end
```

### Search Index Setup

```mermaid
erDiagram
    ISSUES {
        uuid id PK
        varchar(500) title
        text description
        varchar(200) site
        enum severity
        enum status
        timestamp created_at
        timestamp updated_at
        tsvector title_search "GIN indexed for FTS"
    }

    ISSUES ||--o{ GIN_INDEX : "title_search"
```

### API Request/Response Structure

```mermaid
graph TD
    A[GET /issues] --> B{Query Parameters}
    B --> B1["q=consent (search)"]
    B --> B2["status=open (filter)"]
    B --> B3["severity=critical (filter)"]
    B --> B4["page=1, pageSize=20"]

    B1 --> C[Combined Query]
    B2 --> C
    B3 --> C
    B4 --> C

    C --> D[Response]
    D --> D1["issues: [...]"]
    D --> D2["pagination: {total, page, pageSize, totalPages}"]

    E[GET /issues/dashboard] --> F[Response]
    F --> F1["statusCounts: {open: N, in_progress: N, resolved: N}"]
    F --> F2["severityCounts: {minor: N, major: N, critical: N}"]

    G[POST /issues/import] --> H{Request Body}
    H --> H1["Content-Type: multipart/form-data"]
    H --> H2["file: issues.csv"]

    H1 --> I{Response}
    H2 --> I
    I -->|Success| I1["201: {message, count}"]
    I -->|Failure| I2["400: {error, details: [{row, field, message}]}"]
```
