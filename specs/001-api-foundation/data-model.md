# Data Model: API Foundation & Data Connectivity

**Feature**: 001-api-foundation
**Date**: 2026-01-07
**Status**: No database tables required for this milestone

## Overview

This milestone establishes database connectivity infrastructure only. No data tables, schemas, or migrations are created. The health check endpoint validates connectivity by executing a lightweight query (`SELECT 1`) that does not require any tables to exist.

## Conceptual Entities (No Database Tables)

### Health Status (Runtime Entity Only)

Represents the operational state of the backend application. This is **not persisted** in the database - it is generated on-demand by the health check endpoint.

**Attributes**:
- `status` (string, enum: "healthy" | "unhealthy"): Overall application health
- `database` (string, enum: "connected" | "disconnected"): Database connectivity status
- `timestamp` (ISO 8601 datetime): Time when health check was performed
- `error` (string, optional): User-friendly error message if database is disconnected

**Validation Rules**:
- `status` must be "healthy" when database is "connected"
- `status` must be "unhealthy" when database is "disconnected"
- `timestamp` must be in ISO 8601 format (e.g., "2026-01-07T10:30:00.000Z")
- `error` must not contain sensitive information (credentials, connection strings, IP addresses)

**Example**:
```json
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2026-01-07T10:30:00.000Z"
}
```

---

### Database Connection Pool (Configuration Entity)

Manages reusable PostgreSQL connections. This is a **runtime configuration** defined in code, not a database table.

**Configuration Attributes**:
- `host` (string): Database hostname (localhost for local, RDS endpoint for AWS)
- `port` (integer, default: 5432): PostgreSQL port number
- `database` (string): Database name (e.g., "trial_issues")
- `user` (string): PostgreSQL username
- `password` (string, sensitive): PostgreSQL password
- `min` (integer, default: 2): Minimum number of connections to maintain in pool
- `max` (integer, default: 10-20): Maximum number of connections allowed in pool
- `connectionTimeoutMillis` (integer, default: 30000): Connection timeout in milliseconds
- `idleTimeoutMillis` (integer, default: 10000): Idle connection timeout in milliseconds

**Validation Rules**:
- All fields except `min`, `max`, `connectionTimeoutMillis`, `idleTimeoutMillis` are required
- `port` must be a valid integer (1-65535)
- `min` must be >= 1
- `max` must be >= `min`
- `connectionTimeoutMillis` and `idleTimeoutMillis` must be positive integers

**Source**:
Loaded from environment variables (.env file or system environment):
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=trial_issues
DB_USER=postgres
DB_PASSWORD=secure_password
```

---

## Database Schema (Future Milestones)

No database schema is defined for this milestone. Future milestones will introduce the `issues` table and related schema:

- **Milestone 2**: `issues` table (CRUD operations)
- **Milestone 3**: Full-text search indexes, aggregation views
- **Milestone 4**: (Frontend only, no new tables)
- **Milestone 5**: (Deployment configuration, no new tables)

---

## Validation Query

The health check endpoint executes this query to validate database connectivity:

```sql
SELECT 1 AS health_check;
```

**Purpose**:
- Confirms database is reachable
- Validates authentication credentials
- Tests connection pool functionality
- Minimal overhead (no table access required)

**Expected Result**:
```json
{ "health_check": 1 }
```

If this query fails, the database is considered disconnected.

---

## No Migrations Required

Since no tables are created in this milestone, there are no database migrations. Migration framework (e.g., `node-pg-migrate` or Sequelize migrations) will be introduced in Milestone 2 when the `issues` table is created.

---

## Relationships (Future)

No entity relationships exist in this milestone. Future milestones will introduce:

- Issues → Sites (many-to-one, if sites become a separate table)
- Issues → Users (many-to-one, if multi-user support is added)

---

## Summary

This milestone focuses purely on infrastructure connectivity. No data is persisted, and no database tables are created. The health check endpoint validates that the application can connect to PostgreSQL and execute queries, establishing the foundation for data operations in subsequent milestones.
