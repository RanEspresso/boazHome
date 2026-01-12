# Phase 0: Research & Technology Decisions

**Feature**: Core Issue Data Operations (002-issue-crud)
**Date**: 2026-01-08

## Research Questions

Based on Technical Context in plan.md, the following decisions needed investigation:

1. **Validation Library Choice**: Joi vs Zod for request validation
2. **Pagination Strategy**: LIMIT/OFFSET vs Cursor-based pagination
3. **Concurrent Write Protection**: SELECT FOR UPDATE vs Optimistic locking with version fields
4. **UUID Generation**: Database-generated (gen_random_uuid()) vs Application-generated (crypto.randomUUID())

## Decision 1: Validation Library

**Decision**: Use **Joi 17.x**

**Rationale**:
- Mature library with 20M+ weekly npm downloads
- Excellent Express.js integration examples
- Clear error messages out of the box
- No TypeScript dependency (this is a JavaScript project)
- Well-documented patterns for nested validation and custom rules
- Existing error handling middleware from Milestone 1 easily integrates with Joi errors

**Alternatives Considered**:
- **Zod 3.x**: TypeScript-first library
  - Pros: Type inference, newer API, smaller bundle
  - Cons: Requires TypeScript for full benefits, less Express-specific documentation
  - Rejected: Overkill for JavaScript project without TS compilation
- **express-validator**: Built on validator.js
  - Pros: Express-native middleware API
  - Cons: More verbose, less composable validation schemas
  - Rejected: Joi schemas are more maintainable for complex validation rules

**Implementation Notes**:
- Install: `npm install joi`
- Create schemas in `models/issue.js`
- Middleware wrapper in `middleware/validation.js` to handle Joi errors
- Reuse existing error sanitization from Milestone 1

## Decision 2: Pagination Strategy

**Decision**: Use **LIMIT/OFFSET with separate COUNT query**

**Rationale**:
- Simple implementation for pilot scale (<5K issues)
- Standard PostgreSQL pattern, well-understood by any engineer
- Works correctly for sorting by created_at DESC (no timestamp collisions expected)
- Two queries (COUNT + SELECT) acceptable for 2-user pilot load
- Client can easily calculate page numbers and total pages

**Alternatives Considered**:
- **Cursor-based pagination** (keyset pagination):
  - Pros: Better performance at large scale (no OFFSET scan)
  - Cons: More complex client integration (opaque cursors), harder to implement "jump to page N"
  - Rejected: Overkill for pilot, OFFSET performance fine until ~100K rows
- **Single query with window functions** (COUNT OVER):
  - Pros: One query instead of two
  - Cons: Slightly more complex SQL, marginal performance gain
  - Rejected: Premature optimization, two queries clearer to read

**Implementation Notes**:
```sql
-- Count query
SELECT COUNT(*) FROM issues;

-- Data query
SELECT * FROM issues
ORDER BY created_at DESC
LIMIT 20 OFFSET 0;
```

Response format:
```json
{
  "issues": [...],
  "pagination": {
    "total": 100,
    "page": 1,
    "pageSize": 20,
    "totalPages": 5
  }
}
```

## Decision 3: Concurrent Write Protection

**Decision**: Use **SELECT FOR UPDATE (pessimistic locking)**

**Rationale**:
- Prevents lost updates for concurrent PUT requests to same issue
- Simple PostgreSQL feature, no additional schema columns needed
- Pilot has 2 users, lock contention negligible
- Clear semantics: lock acquired during transaction, released on commit/rollback
- Works seamlessly with existing pg connection pool

**Alternatives Considered**:
- **Optimistic locking with version column**:
  - Pros: No locks, better for high contention scenarios
  - Cons: Requires additional `version` column, more complex error handling for version conflicts
  - Rejected: Added complexity not justified for 2-user pilot
- **No locking (last-write-wins)**:
  - Pros: Simplest implementation
  - Cons: Violates Constitution Principle IV (data integrity), potential data loss
  - Rejected: Unacceptable per constitution

**Implementation Notes**:
```javascript
// In update transaction:
const client = await pool.connect();
try {
  await client.query('BEGIN');
  const lockResult = await client.query(
    'SELECT * FROM issues WHERE id = $1 FOR UPDATE',
    [issueId]
  );
  if (lockResult.rows.length === 0) {
    throw new NotFoundError();
  }
  // Perform update...
  await client.query('UPDATE issues SET ...');
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
}
```

## Decision 4: UUID Generation Strategy

**Decision**: Use **Database-generated UUIDs (gen_random_uuid())**

**Rationale**:
- PostgreSQL's `gen_random_uuid()` is built-in (PostgreSQL 13+)
- Ensures UUID uniqueness at database level (single source of truth)
- No dependency on application-side UUID library
- Consistent with database-as-authority pattern
- pgcrypto extension not required (gen_random_uuid is core function in PG 13+)

**Alternatives Considered**:
- **Application-generated UUIDs (crypto.randomUUID())**:
  - Pros: Generated before INSERT, can return ID immediately
  - Cons: Requires Node.js crypto module, ID generation split across layers
  - Rejected: Less clean separation, database should own ID generation
- **Auto-increment SERIAL integers**:
  - Pros: Simpler, smaller storage
  - Cons: Sequential IDs leak information (issue count, creation order), not globally unique
  - Rejected: UUIDs preferred for pilot simplicity and future-proofing

**Implementation Notes**:
```sql
CREATE TABLE issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ...
);
```

Return ID to client in INSERT response:
```javascript
const result = await pool.query(
  'INSERT INTO issues (...) VALUES (...) RETURNING *',
  [...]
);
return result.rows[0]; // Includes generated id field
```

## Best Practices Research

### Error Handling Patterns

**Standard REST Error Codes**:
- 200 OK: Successful GET, PUT
- 201 Created: Successful POST
- 204 No Content: Successful DELETE
- 400 Bad Request: Validation errors
- 404 Not Found: Issue ID doesn't exist
- 500 Internal Server Error: Database errors, unexpected failures

**Error Response Format** (consistent with Milestone 1):
```json
{
  "error": "Validation failed",
  "details": [
    {"field": "title", "message": "Title is required"},
    {"field": "severity", "message": "Must be one of: minor, major, critical"}
  ]
}
```

### PostgreSQL Enum Types

**Decision**: Use native PostgreSQL ENUM types for severity and status

**Rationale**:
- Database enforces valid values at schema level (defense in depth)
- Query planner can optimize enum comparisons
- Self-documenting schema (enum values visible in psql \d+ issues)
- No need for separate lookup tables for 3 values

**Implementation**:
```sql
CREATE TYPE severity_enum AS ENUM ('minor', 'major', 'critical');
CREATE TYPE status_enum AS ENUM ('open', 'in_progress', 'resolved');

CREATE TABLE issues (
  ...
  severity severity_enum NOT NULL,
  status status_enum NOT NULL,
  ...
);
```

### Timestamp Management

**Decision**: Use `TIMESTAMP WITH TIME ZONE` with database defaults

**Rationale**:
- Store timestamps in UTC (PostgreSQL default for timestamptz)
- Database-managed via DEFAULT CURRENT_TIMESTAMP and triggers
- Ensures consistent timezone handling
- No application-side timestamp logic needed

**Implementation**:
```sql
CREATE TABLE issues (
  ...
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_issues_updated_at BEFORE UPDATE ON issues
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## Integration Patterns

### Express.js Route Organization

Follow existing pattern from Milestone 1:

```
src/routes/issues.js
- Thin route definitions
- Call validation middleware
- Delegate to business logic
- Return standardized responses
```

### Database Query Organization

**Pattern**: Keep SQL in route handlers for pilot simplicity

**Rationale**:
- No repository layer needed for 2-week pilot
- Direct pg.Pool queries acceptable for 5 operations (CREATE, READ, LIST, UPDATE, DELETE)
- Future refactor to repository layer if complexity grows (Milestone 3+)

**Not using ORM** (Sequelize/TypeORM):
- Rejected: Added dependency overhead
- Rejected: Hide SQL, harder to optimize queries
- Pilot benefits from transparent SQL visibility

## Dependencies to Add

```json
{
  "dependencies": {
    "joi": "^17.11.0"
  }
}
```

Existing dependencies from Milestone 1 (no changes needed):
- express: 4.x
- pg: 8.x
- dotenv: 16.x

## Summary

All technical decisions resolved. No NEEDS CLARIFICATION markers remain. Ready for Phase 1 design.

**Key Takeaways**:
- Joi for validation (mature, Express-friendly)
- LIMIT/OFFSET pagination (simple, sufficient for pilot)
- SELECT FOR UPDATE for concurrent writes (clean, no version column)
- Database-generated UUIDs (single source of truth)
- PostgreSQL enums for severity/status (database-level validation)
- Timestamp triggers for auto-update (database-managed)
