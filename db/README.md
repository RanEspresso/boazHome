# Database Schema

This document describes the PostgreSQL database schema for the Trial Issue Log application.

## Database Choice

**PostgreSQL 14+** was selected for the following reasons:

**For the Home Assignment:**
- ACID compliance ensures data integrity for clinical trial issues
- Native ENUM types for constrained `severity` and `status` fields
- Built-in full-text search with GIN indexes (no external search service needed)
- UUID support for distributed-friendly primary keys
- AWS RDS free tier availability

**For Production Scale:**
- Proven scalability to billions of rows
- JSON/JSONB support for future flexible field requirements
- Row-level security for multi-tenant scenarios
- Excellent tooling ecosystem (pg_dump, pg_restore, logical replication)
- Strong community support and long-term viability

## Schema

### ENUM Types

```sql
CREATE TYPE severity_enum AS ENUM ('minor', 'major', 'critical');
CREATE TYPE status_enum AS ENUM ('open', 'in_progress', 'resolved');
```

### Issues Table

```sql
CREATE TABLE issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  description TEXT NOT NULL,
  site VARCHAR(200) NOT NULL,
  severity severity_enum NOT NULL,
  status status_enum NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  title_search tsvector GENERATED ALWAYS AS (to_tsvector('english', title)) STORED
);
```

### Field Descriptions

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Unique identifier, auto-generated |
| `title` | VARCHAR(500) | Brief summary of the issue |
| `description` | TEXT | Detailed explanation (max 10,000 chars enforced by app) |
| `site` | VARCHAR(200) | Hospital/clinic location (e.g., "Site-101") |
| `severity` | ENUM | Impact level: `minor`, `major`, or `critical` |
| `status` | ENUM | Lifecycle state: `open`, `in_progress`, or `resolved` |
| `created_at` | TIMESTAMPTZ | Auto-set on creation, immutable |
| `updated_at` | TIMESTAMPTZ | Auto-updated on any modification via trigger |
| `title_search` | tsvector | Auto-generated for full-text search |

### Indexes

| Index | Type | Purpose |
|-------|------|---------|
| `idx_issues_created_at` | B-tree DESC | Default sorting (newest first) |
| `idx_issues_title_search` | GIN | Full-text search on titles |
| `idx_issues_status` | B-tree | Status filter queries |
| `idx_issues_severity` | B-tree | Severity filter queries |

### Triggers

- **`update_issues_updated_at`**: Automatically updates the `updated_at` timestamp on any row modification.

## Migrations

Migration files are located in `server/migrations/`:

1. **001_create_issues_table.sql** - Creates the issues table with ENUM types and triggers
2. **002_add_fts_index.sql** - Adds full-text search capabilities

To run migrations:

```bash
cd server
npm run migrate
```

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────┐
│                      issues                          │
├─────────────────────────────────────────────────────┤
│ PK │ id           │ UUID          │ NOT NULL        │
├────┼──────────────┼───────────────┼─────────────────┤
│    │ title        │ VARCHAR(500)  │ NOT NULL        │
│    │ description  │ TEXT          │ NOT NULL        │
│    │ site         │ VARCHAR(200)  │ NOT NULL        │
│    │ severity     │ severity_enum │ NOT NULL        │
│    │ status       │ status_enum   │ NOT NULL        │
│    │ created_at   │ TIMESTAMPTZ   │ NOT NULL, AUTO  │
│    │ updated_at   │ TIMESTAMPTZ   │ NOT NULL, AUTO  │
│    │ title_search │ tsvector      │ GENERATED       │
└─────────────────────────────────────────────────────┘
```

## Connection Configuration

Environment variables required:

```env
DB_HOST=localhost          # or RDS endpoint
DB_PORT=5432
DB_NAME=espresso
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false               # true for RDS
```
