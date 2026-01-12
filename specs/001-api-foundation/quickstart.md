# Quickstart: API Foundation & Data Connectivity

**Feature**: 001-api-foundation
**Goal**: Get the Node.js backend running locally with PostgreSQL connectivity in under 10 minutes

## Prerequisites

- Node.js LTS (v18 or v20) installed
- npm (comes with Node.js)
- PostgreSQL 14+ running locally OR Docker installed
- Git (to clone repository)

---

## Step 1: Start PostgreSQL Database

### Option A: Using Docker (Recommended)

```bash
# Start PostgreSQL in Docker container
docker run --name trial-db \
  -e POSTGRES_DB=trial_issues \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  -d postgres:15-alpine

# Verify container is running
docker ps | grep trial-db
```

### Option B: Using Local PostgreSQL Installation

```bash
# Create database (macOS/Linux)
psql -U postgres -c "CREATE DATABASE trial_issues;"

# Windows (using pgAdmin or psql.exe)
# Connect to PostgreSQL and run: CREATE DATABASE trial_issues;
```

---

## Step 2: Clone Repository and Install Dependencies

```bash
# Clone repository (replace with actual repo URL)
git clone <repository-url>
cd trial-issue-log

# Checkout feature branch
git checkout 001-api-foundation

# Install dependencies
cd server
npm install
```

**Expected Dependencies** (from research.md):
- express (web framework)
- pg (PostgreSQL client)
- dotenv (environment configuration)
- jest (testing framework)
- supertest (HTTP testing)

---

## Step 3: Configure Environment Variables

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your preferred editor
nano .env  # or vim .env, or code .env
```

**Local Development Configuration** (.env):
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=trial_issues
DB_USER=postgres
DB_PASSWORD=postgres
NODE_ENV=development
PORT=3000
```

---

## Step 4: Start the Backend Application

```bash
# From server/ directory
npm start

# Expected output:
# Server listening on port 3000
# Database connection pool initialized
```

---

## Step 5: Test Health Check Endpoint

### Using curl:

```bash
# Test health endpoint
curl http://localhost:3000/health

# Expected response (HTTP 200):
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2026-01-07T10:30:00.000Z"
}
```

### Using Browser:

Navigate to: `http://localhost:3000/health`

You should see the JSON response indicating healthy status and connected database.

---

## Step 6: Run Tests

```bash
# Run all tests
npm test

# Run only integration tests
npm test -- tests/integration

# Run only unit tests
npm test -- tests/unit

# Run tests with coverage
npm test -- --coverage
```

**Expected Test Output**:
```
PASS tests/integration/health.test.js
  ✓ GET /health returns 200 when database is connected (150ms)
  ✓ GET /health returns 503 when database is unreachable (50ms)
  ✓ GET /health does not expose credentials in error messages (75ms)

PASS tests/unit/pool.test.js
  ✓ Connection pool is configured with correct parameters (10ms)
  ✓ Connection pool reuses connections (30ms)

PASS tests/unit/errors.test.js
  ✓ Error sanitization removes sensitive information (5ms)

Test Suites: 3 passed, 3 total
Tests:       6 passed, 6 total
```

---

## Troubleshooting

### Issue: "Database service not reachable"

**Symptoms**: Health endpoint returns HTTP 503 with "Database service not reachable"

**Solutions**:
1. Verify PostgreSQL is running:
   ```bash
   # Docker
   docker ps | grep trial-db

   # Local PostgreSQL (macOS)
   brew services list | grep postgresql

   # Local PostgreSQL (Linux)
   sudo systemctl status postgresql
   ```

2. Check database connection parameters in .env match your PostgreSQL configuration

3. Test connection manually:
   ```bash
   psql -h localhost -p 5432 -U postgres -d trial_issues
   ```

---

### Issue: "Database authentication error"

**Symptoms**: Health endpoint returns HTTP 503 with "Database authentication error"

**Solutions**:
1. Verify `DB_USER` and `DB_PASSWORD` in .env match PostgreSQL credentials

2. For Docker PostgreSQL, ensure you used correct credentials when starting container

3. Reset PostgreSQL password if needed:
   ```bash
   # Docker
   docker exec -it trial-db psql -U postgres -c "ALTER USER postgres WITH PASSWORD 'postgres';"
   ```

---

### Issue: "Cannot find module 'express'"

**Symptoms**: Application fails to start with module not found errors

**Solutions**:
1. Install dependencies:
   ```bash
   cd server
   npm install
   ```

2. Verify package.json exists and contains required dependencies

3. Delete node_modules and reinstall:
   ```bash
   rm -rf node_modules
   npm install
   ```

---

### Issue: Tests fail with "Database connection timeout"

**Symptoms**: Integration tests fail or hang waiting for database

**Solutions**:
1. Ensure PostgreSQL is running before running tests

2. Use separate test database:
   ```bash
   psql -U postgres -c "CREATE DATABASE trial_issues_test;"
   ```

3. Configure test environment variables (create .env.test):
   ```
   DB_NAME=trial_issues_test
   NODE_ENV=test
   ```

---

## Next Steps

Once the health check endpoint returns HTTP 200 with "healthy" status:

1. **Deploy to AWS (User Story 3)**:
   - Follow AWS deployment guide in `specs/001-api-foundation/README.md` (future)
   - Provision RDS PostgreSQL instance
   - Deploy backend to EC2 instance
   - Test health endpoint via EC2 public URL

2. **Proceed to Milestone 2**:
   - Implement CRUD operations for issues
   - Create database schema (issues table)
   - Build REST API endpoints

---

## Quick Reference Commands

```bash
# Start PostgreSQL (Docker)
docker start trial-db

# Stop PostgreSQL (Docker)
docker stop trial-db

# View PostgreSQL logs (Docker)
docker logs trial-db

# Start backend
cd server && npm start

# Run tests
npm test

# Check health endpoint
curl http://localhost:3000/health

# View backend logs
npm start  # logs appear in console
```

---

## Success Criteria Validation

Verify these success criteria from spec.md are met:

- ✅ Backend application starts within 10 seconds
- ✅ Health check endpoint responds within 2 seconds
- ✅ System handles 100 concurrent health check requests (use `ab` or `wrk` for load testing)
- ✅ Connection pool prevents resource leaks (check `docker stats trial-db` or PostgreSQL connection count)
- ✅ Error messages never expose sensitive credentials (test with wrong .env values)
- ✅ Local developers can configure database using only .env file

---

## Additional Resources

- **OpenAPI Specification**: `specs/001-api-foundation/contracts/health-endpoint.yaml`
- **Research Notes**: `specs/001-api-foundation/research.md`
- **Data Model**: `specs/001-api-foundation/data-model.md` (no tables for this milestone)
- **Implementation Plan**: `specs/001-api-foundation/plan.md`
