# Phase 1: Data Model

**Feature**: Core Issue Data Operations (002-issue-crud)
**Date**: 2026-01-08

## Entity: Issue

Represents a clinical trial protocol deviation or operational problem discovered during site visits.

### Fields

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique identifier, database-generated |
| `title` | VARCHAR(500) | NOT NULL | Brief summary of the issue |
| `description` | TEXT | NOT NULL | Detailed explanation of what was observed |
| `site` | VARCHAR(200) | NOT NULL | Hospital/clinic location where issue was discovered |
| `severity` | severity_enum | NOT NULL | Impact level: minor, major, or critical |
| `status` | status_enum | NOT NULL | Lifecycle state: open, in_progress, or resolved |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Auto-set on creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Auto-updated on modification via trigger |

### Enum Types

**severity_enum**:
- `minor`: Low impact issue (e.g., missing signature, typo in documentation)
- `major`: Moderate impact (e.g., protocol deviation, equipment malfunction)
- `critical`: High impact / urgent (e.g., patient safety risk, regulatory violation)

**status_enum**:
- `open`: Initial state, awaiting investigation
- `in_progress`: Active work in progress, coordinator addressing issue
- `resolved`: Issue closed, no further action needed

### Validation Rules

#### Application-Level (Joi):
```javascript
const issueSchema = Joi.object({
  title: Joi.string().max(500).required(),
  description: Joi.string().max(10000).required(),
  site: Joi.string().max(200).required(),
  severity: Joi.string().valid('minor', 'major', 'critical').required(),
  status: Joi.string().valid('open', 'in_progress', 'resolved').required()
});
```

#### Database-Level:
- ENUM constraints enforce valid values for severity and status
- NOT NULL constraints prevent missing required fields
- VARCHAR length limits prevent oversized text
- TEXT type for description allows up to ~1GB (PostgreSQL limit, practical limit 10,000 chars from application validation)

### State Transitions

**Status Lifecycle**:
```
open → in_progress → resolved
  ↑         ↓            ↓
  └─────────┴────────────┘
  (Issues can be reopened from any state)
```

**Severity Changes**:
- Any severity can transition to any other severity (escalation/downgrade)
- No restrictions on severity transitions
- Severity is independent of status (critical issue can be resolved, minor issue can be open)

### Indexes

**Primary Index**:
- `id` (PRIMARY KEY) - Clustered B-tree index for fast lookups by ID

**Future Indexes** (deferred to Milestone 3):
- GIN index on `title` for full-text search
- B-tree index on `status` for filtering
- B-tree index on `severity` for filtering
- Composite index on `(status, severity, created_at)` for filtered listing

### Relationships

**Current**: None (Issues are independent entities)

**Future** (out of scope for pilot):
- `site_id` foreign key to Sites table (normalize site names)
- `created_by_user_id` foreign key to Users table (track who created issue)
- `assigned_to_user_id` foreign key to Users table (track who is investigating)
- One-to-many with Comments table (issue discussion threads)
- One-to-many with Attachments table (photos, PDFs)
- Many-to-many with Tags table (categorization)

## Database Migration

**File**: `server/migrations/001_create_issues_table.sql`

```sql
-- Create custom ENUM types
CREATE TYPE severity_enum AS ENUM ('minor', 'major', 'critical');
CREATE TYPE status_enum AS ENUM ('open', 'in_progress', 'resolved');

-- Create issues table
CREATE TABLE issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  description TEXT NOT NULL,
  site VARCHAR(200) NOT NULL,
  severity severity_enum NOT NULL,
  status status_enum NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create trigger function for auto-updating updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at on UPDATE
CREATE TRIGGER update_issues_updated_at
BEFORE UPDATE ON issues
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Create index on created_at for default sorting (newest first)
CREATE INDEX idx_issues_created_at ON issues(created_at DESC);

-- Comments for documentation
COMMENT ON TABLE issues IS 'Clinical trial protocol deviations and operational problems';
COMMENT ON COLUMN issues.id IS 'Unique identifier (UUID v4)';
COMMENT ON COLUMN issues.title IS 'Brief summary, max 500 characters';
COMMENT ON COLUMN issues.description IS 'Detailed explanation, max 10,000 characters (enforced by application)';
COMMENT ON COLUMN issues.site IS 'Hospital/clinic location, max 200 characters';
COMMENT ON COLUMN issues.severity IS 'Impact level: minor, major, or critical';
COMMENT ON COLUMN issues.status IS 'Lifecycle state: open, in_progress, or resolved';
COMMENT ON COLUMN issues.created_at IS 'Auto-set on creation, immutable';
COMMENT ON COLUMN issues.updated_at IS 'Auto-updated on any modification via trigger';
```

## Rollback Migration

**File**: `server/migrations/001_rollback_issues_table.sql`

```sql
-- Drop trigger
DROP TRIGGER IF EXISTS update_issues_updated_at ON issues;

-- Drop trigger function
DROP FUNCTION IF EXISTS update_updated_at_column();

-- Drop table
DROP TABLE IF EXISTS issues;

-- Drop custom types
DROP TYPE IF EXISTS status_enum;
DROP TYPE IF EXISTS severity_enum;
```

## Data Integrity Guarantees

### Enforced by Database:
1. **Unique IDs**: UUID collision probability negligible (2^122 unique values)
2. **Required Fields**: NOT NULL constraints prevent incomplete records
3. **Valid Enums**: Database rejects invalid severity/status values
4. **Timestamp Consistency**: Triggers ensure updated_at always >= created_at
5. **Text Length**: VARCHAR limits prevent memory exhaustion attacks

### Enforced by Application:
1. **Field Length Limits**: Joi validation enforces max lengths before database
2. **UTF-8 Encoding**: PostgreSQL TEXT handles all valid Unicode
3. **Concurrent Writes**: SELECT FOR UPDATE prevents lost updates
4. **Pagination Bounds**: Application validates page/pageSize parameters

### Not Enforced (Accepted Trade-offs):
1. **Duplicate Detection**: No unique constraint on (title, site) - duplicates allowed
2. **Cascading Deletes**: No foreign keys yet (deferred to multi-table schema)
3. **Audit History**: updated_at tracks when, not what changed or who changed it
4. **Soft Deletes**: Permanent deletion only, no recovery mechanism

## Example Records

```json
[
  {
    "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "title": "Missing informed consent signature",
    "description": "Subject 102 consent form lacks witness signature on page 3. Form dated 2024-01-15. Consent was obtained but witness forgot to sign before leaving site.",
    "site": "Boston General Hospital",
    "severity": "critical",
    "status": "open",
    "created_at": "2024-01-16T09:30:00Z",
    "updated_at": "2024-01-16T09:30:00Z"
  },
  {
    "id": "a1b2c3d4-e5f6-4789-a012-3456789abcde",
    "title": "Equipment malfunction during procedure",
    "description": "Centrifuge C-2 made unusual noise and stopped mid-cycle at 14:30. Samples were retrieved and re-processed on backup unit C-4. Equipment tagged for maintenance.",
    "site": "Stanford Medical Center",
    "severity": "major",
    "status": "in_progress",
    "created_at": "2024-01-15T14:45:00Z",
    "updated_at": "2024-01-15T16:20:00Z"
  },
  {
    "id": "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
    "title": "Typo in participant information sheet",
    "description": "Study coordinator name misspelled as 'Smtih' instead of 'Smith' on page 2 of info sheet. Corrected version printed and provided to new participants.",
    "site": "UCLA Medical Center",
    "severity": "minor",
    "status": "resolved",
    "created_at": "2024-01-10T08:00:00Z",
    "updated_at": "2024-01-10T10:15:00Z"
  }
]
```
