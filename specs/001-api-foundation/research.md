# Research: API Foundation & Data Connectivity

**Feature**: 001-api-foundation
**Date**: 2026-01-07
**Purpose**: Resolve technical unknowns and establish best practices for Node.js backend with PostgreSQL connectivity

## Research Questions & Findings

### 1. Database Connection Pooling with `pg` Library

**Decision**: Use `pg.Pool` for connection management

**Rationale**:
- `pg` is the de facto standard PostgreSQL client for Node.js (most popular, actively maintained)
- `Pool` class provides automatic connection reuse, preventing connection exhaustion
- Configurable min/max connections allow tuning for both local and AWS RDS deployments
- Built-in support for connection timeouts and error handling
- Lightweight compared to ORMs - appropriate for infrastructure milestone

**Best Practices**:
- Create single Pool instance at application startup, share across routes
- Configure pool size based on environment:
  - Local development: min=2, max=10
  - AWS RDS db.t3.micro: min=2, max=20 (PostgreSQL default max_connections is 100)
- Set connection timeout (30 seconds) and idle timeout (10 seconds) to prevent stale connections
- Gracefully close pool on application shutdown (process.on('SIGTERM'))

**Alternatives Considered**:
- **Sequelize/TypeORM**: ORM heavyweight for simple health check; deferred to data layer milestones
- **pg-promise**: Additional abstraction layer unnecessary for connection pooling only
- **Direct pg.Client**: Requires manual connection management, prone to leaks

**Code Pattern**:
```javascript
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  min: 2,
  max: process.env.NODE_ENV === 'production' ? 20 : 10,
  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 10000
});

// Export singleton instance
module.exports = pool;
```

---

### 2. Environment Configuration Management

**Decision**: Use `dotenv` for environment variable loading

**Rationale**:
- Industry standard for Node.js environment configuration (51M weekly downloads on npm)
- Simple .env file format: `KEY=value` pairs
- Zero-dependency, minimal overhead
- Prevents hardcoded credentials per FR-003 requirement
- Works seamlessly for both local development and AWS deployment (EC2 can use .env or system env vars)

**Best Practices**:
- Load dotenv as early as possible in application startup: `require('dotenv').config()`
- Provide `.env.example` with placeholder values (no actual credentials)
- Add `.env` to `.gitignore` to prevent credential leakage
- Validate required environment variables on startup, fail fast with clear error messages
- For AWS EC2: Either upload .env file to instance OR set system environment variables

**Alternatives Considered**:
- **config package**: More complex than needed for simple key-value pairs
- **System environment variables only**: Less developer-friendly for local setup
- **JSON/YAML config files**: Risk of committing credentials if not careful

**Required Environment Variables**:
```
DB_HOST=localhost             # or RDS endpoint for AWS
DB_PORT=5432
DB_NAME=trial_issues
DB_USER=postgres
DB_PASSWORD=secure_password
NODE_ENV=development          # or production
PORT=3000                     # Express server port
```

---

### 3. Health Check Endpoint Design

**Decision**: GET `/health` endpoint with structured JSON response

**Rationale**:
- RESTful convention: health checks use GET (idempotent, no side effects)
- `/health` is standard path recognized by load balancers and monitoring tools
- JSON response provides machine-readable status for automation
- Separate `status` field (up/down) from `database` field (connected/disconnected) for granular diagnosis

**Best Practices**:
- Return HTTP 200 when both application and database are healthy
- Return HTTP 503 (Service Unavailable) when database is unreachable
- Include timestamp for debugging and caching purposes
- Execute lightweight database query (SELECT 1) to validate connectivity
- Catch and sanitize database errors per FR-005 (no credential exposure)

**Response Format**:
```javascript
// Success (HTTP 200)
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2026-01-07T10:30:00.000Z"
}

// Database Error (HTTP 503)
{
  "status": "unhealthy",
  "database": "disconnected",
  "error": "Database connection failed",
  "timestamp": "2026-01-07T10:30:00.000Z"
}
```

**Alternatives Considered**:
- **Plain text response**: Less structured, harder to parse programmatically
- **POST endpoint**: Violates REST conventions (health checks should be GET)
- **Multiple endpoints** (/health, /db-health): Over-engineering for single database dependency

---

### 4. Error Handling Without Credential Leakage

**Decision**: Custom error sanitization middleware + error message allowlist

**Rationale**:
- Database errors often contain connection strings, IP addresses, and credentials
- Express error handling middleware can intercept and sanitize errors before response
- Allowlist approach: only return predefined error messages to clients
- Log full error details server-side for debugging, return sanitized messages to clients

**Best Practices**:
- Create error sanitization utility function
- Map database error codes to user-friendly messages:
  - Connection timeout → "Database temporarily unavailable"
  - Authentication failure → "Database configuration error"
  - Connection refused → "Database service not reachable"
- Never include in client responses: passwords, connection strings, IP addresses, stack traces
- Log full errors using console.error() or logging library for server-side troubleshooting

**Implementation Pattern**:
```javascript
function sanitizeError(error) {
  // Remove sensitive data from error messages
  const safeErrors = {
    'ECONNREFUSED': 'Database service not reachable',
    'ETIMEDOUT': 'Database connection timeout',
    '28P01': 'Database authentication error',
    'ENOTFOUND': 'Database host not found'
  };

  return safeErrors[error.code] || 'Database connection failed';
}
```

**Alternatives Considered**:
- **Pass-through errors**: Violates FR-005, exposes credentials
- **Generic "Internal Server Error"**: Less actionable for debugging
- **Regex-based scrubbing**: Fragile, may miss edge cases

---

### 5. Testing Strategy for Infrastructure Layer

**Decision**: Jest + Supertest for integration tests, Jest for unit tests

**Rationale**:
- Jest is industry standard for Node.js testing (mature, built-in coverage, snapshot support)
- Supertest allows HTTP endpoint testing without starting actual server
- Integration tests validate end-to-end health check flow against real PostgreSQL database
- Unit tests validate connection pool configuration and error sanitization logic

**Best Practices**:
- Use Docker PostgreSQL for local integration tests (consistent environment)
- Create test database separate from development database
- Test both success and failure scenarios:
  - Successful database connection → HTTP 200
  - Database unreachable → HTTP 503
  - Missing environment variables → Application startup failure
  - Connection pool exhaustion → Graceful degradation
- Run tests before deployment per constitution Principle II (Local-First Testing)

**Test Structure**:
```
tests/
├── integration/
│   └── health.test.js        # End-to-end health endpoint tests
└── unit/
    ├── pool.test.js          # Connection pool configuration tests
    └── errors.test.js        # Error sanitization tests
```

**Alternatives Considered**:
- **Mocha + Chai**: More configuration overhead than Jest
- **Mocking database**: Doesn't validate real connection behavior
- **No tests**: Violates constitution Principle II

---

### 6. AWS RDS PostgreSQL Configuration

**Decision**: RDS PostgreSQL 14 or 15, db.t3.micro instance, single-AZ deployment

**Rationale**:
- PostgreSQL 14/15 balances modern features with stability
- db.t3.micro fits AWS free tier (750 hours/month for 12 months)
- Single-AZ sufficient for 2-week pilot (Multi-AZ adds cost, unnecessary for demo)
- Managed service per constitution Principle III (no manual patching/backups)

**Best Practices**:
- Enable automated backups (7-day retention, though account deleted after 2 weeks)
- Configure security group: Allow inbound PostgreSQL (port 5432) from EC2 security group only
- Use VPC for network isolation between EC2 and RDS
- Enable encryption at rest (free tier compatible)
- Set public accessibility to false (only EC2 can connect)

**Connection Configuration**:
```
DB_HOST=<rds-endpoint>.rds.amazonaws.com
DB_PORT=5432
DB_NAME=trial_issues
DB_USER=postgres
DB_PASSWORD=<generated-secure-password>
```

**Alternatives Considered**:
- **Self-hosted PostgreSQL on EC2**: Violates constitution (managed services preferred)
- **Aurora Serverless**: Not free tier eligible, over-engineering for 2-user pilot
- **db.t2.micro**: t3 instances offer better performance for same cost

---

## Technology Stack Summary

| Layer | Technology | Version | Justification |
|-------|-----------|---------|---------------|
| Runtime | Node.js | LTS (v18/v20) | Constitution requirement, assignment constraint |
| Framework | Express.js | 4.x | Minimal overhead, largest ecosystem, constitution requirement |
| Database Client | pg | 8.x | Industry standard, connection pooling, active maintenance |
| Environment Config | dotenv | 16.x | Simple, zero dependencies, industry standard |
| Testing Framework | Jest | 29.x | Comprehensive, built-in coverage, TypeScript support (future) |
| HTTP Testing | Supertest | 6.x | Integrates with Express, no server startup needed |
| Database | PostgreSQL | 14 or 15 | RDS managed service, FTS support (future milestones) |

---

## Implementation Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| RDS provisioning failure during AWS deployment | Medium | High | Document manual RDS setup steps in README.md; test locally with Docker first |
| Connection pool exhaustion under load | Low | Medium | Configure pool max connections based on testing; implement connection timeout |
| Environment variable misconfiguration | Medium | High | Validate required env vars on startup, fail fast with clear error messages |
| Credential leakage in error messages | Low | High | Implement error sanitization middleware, test with deliberately wrong credentials |
| Database connection timeout during EC2-RDS link | Medium | Medium | Configure connection timeout, retry logic in health check |

---

## Next Steps (Phase 1)

1. **Data Model**: Not applicable for this milestone (no tables created)
2. **API Contracts**: Define OpenAPI spec for `/health` endpoint
3. **Quickstart**: Document local setup with Docker PostgreSQL + npm commands
4. **Agent Context**: Update with Express.js, pg, dotenv, Jest, Supertest

All research questions resolved. No outstanding NEEDS CLARIFICATION items. Ready for Phase 1 design.
