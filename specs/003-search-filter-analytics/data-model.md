# Data Model: Search, Filtering & Analytics

**Feature**: 003-search-filter-analytics
**Date**: 2026-01-08
**Based On**: [spec.md](./spec.md), [research.md](./research.md)

## Entity Overview

This milestone does not introduce new entities. It extends the existing `issues` table from Milestone 2 with a full-text search index.

## Existing Entity: Issue

### Current Schema (from Milestone 2)

```sql
CREATE TABLE issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  description TEXT NOT NULL,
  site VARCHAR(200) NOT NULL,
  severity severity_enum NOT NULL,  -- 'minor' | 'major' | 'critical'
  status status_enum NOT NULL,       -- 'open' | 'in_progress' | 'resolved'
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### Schema Extension (this milestone)

```sql
-- Add generated tsvector column for full-text search on title
ALTER TABLE issues ADD COLUMN title_search tsvector
  GENERATED ALWAYS AS (to_tsvector('english', title)) STORED;

-- Create GIN index for efficient full-text search
CREATE INDEX idx_issues_title_search ON issues USING GIN (title_search);

-- Add indexes for filter performance (optional but recommended)
CREATE INDEX idx_issues_status ON issues (status);
CREATE INDEX idx_issues_severity ON issues (severity);
```

### Extended ER Diagram

```mermaid
erDiagram
    ISSUES {
        uuid id PK "Unique identifier (UUID v4)"
        varchar_500 title "Brief summary, required"
        text description "Detailed explanation, required"
        varchar_200 site "Hospital/clinic location"
        severity_enum severity "minor | major | critical"
        status_enum status "open | in_progress | resolved"
        timestamptz created_at "Auto-set on creation"
        timestamptz updated_at "Auto-updated on modification"
        tsvector title_search "Generated FTS column (NEW)"
    }
```

## Field Details

### title_search (NEW)

| Property | Value |
|----------|-------|
| Type | `tsvector` |
| Generation | `GENERATED ALWAYS AS (to_tsvector('english', title)) STORED` |
| Purpose | Full-text search on issue titles |
| Index | GIN index for efficient querying |
| Maintenance | Auto-populated by PostgreSQL on INSERT/UPDATE |
| Searchable | Yes (via `@@` operator with tsquery) |

### Indexing Strategy

| Index Name | Column(s) | Type | Purpose |
|------------|-----------|------|---------|
| `issues_pkey` | id | B-tree | Primary key lookup |
| `idx_issues_created_at` | created_at DESC | B-tree | Default sort order (existing) |
| `idx_issues_title_search` | title_search | GIN | Full-text search (NEW) |
| `idx_issues_status` | status | B-tree | Status filter (NEW, optional) |
| `idx_issues_severity` | severity | B-tree | Severity filter (NEW, optional) |

## Query Patterns

### Search Query

```sql
-- Basic search (exact word matching)
SELECT *, ts_rank(title_search, query) AS rank
FROM issues, plainto_tsquery('english', $1) query
WHERE title_search @@ query
ORDER BY rank DESC, created_at DESC
LIMIT $2 OFFSET $3;

-- Prefix search (partial word matching)
SELECT *, ts_rank(title_search, query) AS rank
FROM issues, to_tsquery('english', $1 || ':*') query
WHERE title_search @@ query
ORDER BY rank DESC, created_at DESC
LIMIT $2 OFFSET $3;
```

### Filter Query

```sql
-- Filter by status only
SELECT * FROM issues WHERE status = $1 ORDER BY created_at DESC;

-- Filter by severity only
SELECT * FROM issues WHERE severity = $1 ORDER BY created_at DESC;

-- Combined filters
SELECT * FROM issues
WHERE status = $1 AND severity = $2
ORDER BY created_at DESC;
```

### Combined Search + Filter Query

```sql
SELECT *, ts_rank(title_search, query) AS rank
FROM issues, plainto_tsquery('english', $1) query
WHERE title_search @@ query
  AND status = $2
  AND severity = $3
ORDER BY rank DESC, created_at DESC
LIMIT $4 OFFSET $5;
```

### Dashboard Aggregation Queries

```sql
-- Status counts
SELECT status, COUNT(*) as count
FROM issues
GROUP BY status;

-- Severity counts
SELECT severity, COUNT(*) as count
FROM issues
GROUP BY severity;
```

### CSV Bulk Insert

```sql
-- All-or-nothing transaction for CSV import
BEGIN;
INSERT INTO issues (title, description, site, severity, status)
VALUES ($1, $2, $3, $4, $5);  -- Repeat for each row
COMMIT;  -- Or ROLLBACK on error
```

## Validation Rules

### Query Parameters

| Parameter | Type | Validation |
|-----------|------|------------|
| q | string | Optional, max 500 chars |
| status | enum | Optional, must be `open`, `in_progress`, or `resolved` |
| severity | enum | Optional, must be `minor`, `major`, or `critical` |
| page | integer | Optional, min 1, default 1 |
| pageSize | integer | Optional, min 1, max 100, default 20 |

### CSV Import Validation

| Field | Validation | Error Message |
|-------|------------|---------------|
| title | Required, max 500 chars | "Title is required and must be <= 500 characters" |
| description | Required | "Description is required" |
| site | Required, max 200 chars | "Site is required and must be <= 200 characters" |
| severity | Required, enum | "Severity must be one of: minor, major, critical" |
| status | Required, enum | "Status must be one of: open, in_progress, resolved" |
| createdAt | Optional, ISO 8601 | Ignored during import (auto-generated) |

## Migration Plan

### Migration File: `002_add_fts_index.sql`

```sql
-- Migration 002: Add full-text search capabilities
-- Feature: Search, Filtering & Analytics (003-search-filter-analytics)
-- Date: 2026-01-08

-- Add generated tsvector column for full-text search on title
ALTER TABLE issues ADD COLUMN title_search tsvector
  GENERATED ALWAYS AS (to_tsvector('english', title)) STORED;

-- Create GIN index for efficient full-text search
CREATE INDEX idx_issues_title_search ON issues USING GIN (title_search);

-- Add indexes for filter performance (optional but improves combined queries)
CREATE INDEX idx_issues_status ON issues (status);
CREATE INDEX idx_issues_severity ON issues (severity);

-- Comments for documentation
COMMENT ON COLUMN issues.title_search IS 'Auto-generated tsvector for full-text search on title field';
COMMENT ON INDEX idx_issues_title_search IS 'GIN index for PostgreSQL FTS on issue titles';
COMMENT ON INDEX idx_issues_status IS 'B-tree index for status filtering';
COMMENT ON INDEX idx_issues_severity IS 'B-tree index for severity filtering';
```

### Rollback Migration: `002_add_fts_index_rollback.sql`

```sql
-- Rollback Migration 002
DROP INDEX IF EXISTS idx_issues_severity;
DROP INDEX IF EXISTS idx_issues_status;
DROP INDEX IF EXISTS idx_issues_title_search;
ALTER TABLE issues DROP COLUMN IF EXISTS title_search;
```

## Data Volume Estimates

| Metric | Estimate | Notes |
|--------|----------|-------|
| Issues count (pilot) | < 100 | 2-week pilot with manual entry |
| Issues count (max) | 5,000 | Reasonable max for pilot scope |
| Index size (title_search) | ~1MB per 10K rows | GIN index on tsvector |
| Query performance | < 100ms | For < 5K rows with proper indexes |
| CSV import (100 rows) | < 10 seconds | All-or-nothing transaction |
