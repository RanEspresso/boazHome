# Research: Search, Filtering & Analytics

**Feature**: 003-search-filter-analytics
**Date**: 2026-01-08
**Status**: Complete

## Research Topics

### 1. PostgreSQL Full-Text Search (FTS) Implementation

**Question**: How to implement efficient text search on `issues.title` using PostgreSQL native capabilities?

**Decision**: Use PostgreSQL FTS with tsvector column and GIN index

**Rationale**:
- PostgreSQL FTS is built-in, no external dependencies (per constitution Principle V)
- GIN indexes provide efficient full-text search with sub-second query times for < 100K rows
- tsvector/tsquery pattern is well-documented and widely used
- Supports partial word matching via `:*` prefix search operator
- Supports phrase search via `<->` proximity operator

**Alternatives Considered**:
1. **LIKE/ILIKE queries**: Rejected - requires full table scan, no relevance ranking, O(n) performance
2. **pg_trgm trigram extension**: Considered - good for fuzzy matching but overkill for exact/partial word matching; requires extension installation on RDS
3. **Elasticsearch**: Rejected - external service, operational overhead, violates constitution Principle V
4. **Application-level filtering**: Rejected - inefficient, loads all data into memory

**Implementation Pattern**:
```sql
-- Add tsvector column with trigger for auto-population
ALTER TABLE issues ADD COLUMN title_search tsvector
  GENERATED ALWAYS AS (to_tsvector('english', title)) STORED;

-- Create GIN index for efficient search
CREATE INDEX idx_issues_title_search ON issues USING GIN (title_search);

-- Query pattern for search
SELECT * FROM issues
WHERE title_search @@ plainto_tsquery('english', $1)
ORDER BY ts_rank(title_search, plainto_tsquery('english', $1)) DESC;
```

**Edge Cases**:
- Empty search query: Return all results (no FTS filter)
- Special characters: `plainto_tsquery` handles escaping automatically
- Partial word matching: Use `to_tsquery` with `:*` suffix for prefix matching

---

### 2. Partial Word Matching Strategy

**Question**: How to support searching "blood" to find "Blood pressure error"?

**Decision**: Use websearch_to_tsquery with prefix matching fallback

**Rationale**:
- PostgreSQL's `plainto_tsquery` doesn't support prefix matching by default
- `websearch_to_tsquery` (PostgreSQL 11+) provides Google-like syntax
- For prefix matching, dynamically append `:*` to search terms

**Implementation Pattern**:
```sql
-- For exact word matching (default)
SELECT * FROM issues
WHERE title_search @@ plainto_tsquery('english', 'consent');

-- For prefix matching (partial words)
SELECT * FROM issues
WHERE title_search @@ to_tsquery('english', 'blood:*');

-- Combined approach: try exact first, fall back to prefix
-- Implementation in application layer
```

**Decision**: Use application-layer logic to detect short search terms (< 4 chars) and apply prefix matching automatically.

---

### 3. Filter Combination with Search

**Question**: How to efficiently combine FTS search with status/severity filters?

**Decision**: Build dynamic WHERE clause with parameterized queries

**Rationale**:
- All filter columns (status, severity) are indexed via enum type
- PostgreSQL query planner efficiently combines GIN index scan with B-tree filter
- No Cartesian product queries (each filter is AND condition)

**Implementation Pattern**:
```javascript
// Dynamic query builder
let whereConditions = [];
let params = [];
let paramIndex = 1;

if (searchTerm) {
  whereConditions.push(`title_search @@ plainto_tsquery('english', $${paramIndex})`);
  params.push(searchTerm);
  paramIndex++;
}

if (status) {
  whereConditions.push(`status = $${paramIndex}`);
  params.push(status);
  paramIndex++;
}

if (severity) {
  whereConditions.push(`severity = $${paramIndex}`);
  params.push(severity);
  paramIndex++;
}

const whereClause = whereConditions.length > 0
  ? `WHERE ${whereConditions.join(' AND ')}`
  : '';
```

**Performance Note**: PostgreSQL will use index intersection when multiple indexed columns are filtered.

---

### 4. Dashboard Aggregation Queries

**Question**: How to efficiently compute counts grouped by status and severity?

**Decision**: Use parallel GROUP BY queries in single request

**Rationale**:
- Two simple COUNT/GROUP BY queries are faster than single complex query
- PostgreSQL can execute these efficiently with sequential scan on < 5K rows
- No additional indexes needed (enum columns are small cardinality)

**Implementation Pattern**:
```sql
-- Status counts
SELECT status, COUNT(*) as count FROM issues GROUP BY status;

-- Severity counts
SELECT severity, COUNT(*) as count FROM issues GROUP BY severity;
```

**Alternatives Considered**:
1. **Single query with GROUPING SETS**: More complex SQL, harder to read, marginal performance gain
2. **Materialized view**: Overkill for < 5K rows, adds staleness concerns
3. **Application-level caching**: Unnecessary complexity for pilot scale

**Response Format**:
```json
{
  "statusCounts": {
    "open": 10,
    "in_progress": 5,
    "resolved": 3
  },
  "severityCounts": {
    "minor": 4,
    "major": 8,
    "critical": 6
  }
}
```

---

### 5. CSV Import Strategy

**Question**: How to implement all-or-nothing CSV import with validation?

**Decision**: Use csv-parse library with streaming parser, validate all rows, then bulk insert in transaction

**Rationale**:
- `csv-parse` is mature, well-tested Node.js CSV parsing library
- Streaming parser handles large files without loading entire file into memory
- All-or-nothing semantics via database transaction (BEGIN/COMMIT/ROLLBACK)
- Row-level validation errors collected before any insert attempt

**Implementation Pattern**:
```javascript
const { parse } = require('csv-parse');

async function importCSV(fileBuffer) {
  const records = [];
  const errors = [];

  // Parse CSV
  const parser = parse(fileBuffer, {
    columns: true, // Use first row as headers
    skip_empty_lines: true,
    trim: true
  });

  let rowNumber = 1;
  for await (const record of parser) {
    rowNumber++;
    const validation = validateIssue(record);
    if (validation.error) {
      errors.push({ row: rowNumber, ...validation.error });
    } else {
      records.push(record);
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  // Bulk insert in transaction
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const record of records) {
      await client.query(
        'INSERT INTO issues (title, description, site, severity, status) VALUES ($1, $2, $3, $4, $5)',
        [record.title, record.description, record.site, record.severity, record.status]
      );
    }
    await client.query('COMMIT');
    return { success: true, count: records.length };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
```

**File Upload Handling**:
- Use `multer` middleware for multipart/form-data parsing
- Store file in memory (memoryStorage) - appropriate for < 1MB files
- Reject files > 1MB or > 1000 rows

---

### 6. File Upload Middleware (Multer)

**Question**: How to handle CSV file uploads in Express.js?

**Decision**: Use multer with memory storage for small files

**Rationale**:
- `multer` is the standard Express.js middleware for multipart/form-data
- Memory storage appropriate for CSV files (typically < 100KB)
- No disk I/O, simpler cleanup, faster processing

**Implementation Pattern**:
```javascript
const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1 * 1024 * 1024, // 1MB max
    files: 1
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  }
});

// Usage in route
router.post('/import', upload.single('file'), async (req, res, next) => {
  const fileBuffer = req.file.buffer;
  // Process CSV...
});
```

---

### 7. Query Parameter Validation

**Question**: How to validate search and filter query parameters?

**Decision**: Extend existing Joi validation with query parameter schemas

**Rationale**:
- Joi already used for request body validation in Milestone 2
- Consistent validation approach across all endpoints
- Clear error messages for invalid parameters

**Implementation Pattern**:
```javascript
const issueQuerySchema = Joi.object({
  q: Joi.string().max(500).allow('').optional(),
  status: Joi.string().valid('open', 'in_progress', 'resolved').optional(),
  severity: Joi.string().valid('minor', 'major', 'critical').optional(),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(20)
});
```

---

## Summary of Decisions

| Topic | Decision | Key Rationale |
|-------|----------|---------------|
| FTS Implementation | PostgreSQL tsvector + GIN | Built-in, no external deps |
| Partial Matching | Prefix search with `:*` | Supports "blood" → "blood pressure" |
| Filter Combination | Dynamic WHERE with AND | Efficient index usage |
| Dashboard Counts | Parallel GROUP BY queries | Simple, fast for pilot scale |
| CSV Parsing | csv-parse library | Mature, streaming, well-tested |
| File Upload | Multer memory storage | Standard Express pattern |
| Query Validation | Joi schema extension | Consistent with existing code |

## Dependencies to Add

```json
{
  "csv-parse": "^5.5.3",
  "multer": "^1.4.5-lts.1"
}
```

## Migration Required

New migration file `002_add_fts_index.sql` to add:
1. Generated tsvector column on `issues.title`
2. GIN index on tsvector column
3. Indexes on status and severity for filter performance (optional, enums are small)
