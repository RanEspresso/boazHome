# Quick Start: Core Issue Data Operations

**Feature**: 002-issue-crud
**Goal**: Implement complete CRUD API for clinical trial issues
**Estimated Time**: 4 hours

## Prerequisites

- Milestone 1 completed: Health check endpoint operational, database connection pool working
- Local PostgreSQL running (Docker or local install)
- Node.js LTS (v20.x) installed
- Dependencies: `express`, `pg`, `dotenv` already installed from Milestone 1

## Phase 1: Database Setup (1 hour)

###  Step 1: Create Database Migration

Create `server/migrations/001_create_issues_table.sql`:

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

-- Auto-update trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_issues_updated_at
BEFORE UPDATE ON issues
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Index for default sorting
CREATE INDEX idx_issues_created_at ON issues(created_at DESC);
```

### Step 2: Run Migration

```bash
cd server
psql -U postgres -d trial_issues -f migrations/001_create_issues_table.sql
```

### Step 3: Verify Schema

```bash
psql -U postgres -d trial_issues -c "\d+ issues"
```

Expected output: Table with 8 columns (id, title, description, site, severity, status, created_at, updated_at)

## Phase 2: Install Dependencies (5 minutes)

### Step 1: Add Joi for Validation

```bash
cd server
npm install joi
```

### Step 2: Verify Installation

```bash
npm list joi
# Should show: joi@17.x.x
```

## Phase 3: Implement API (2 hours)

### Step 1: Create Issue Model

Create `server/src/models/issue.js`:

```javascript
const Joi = require('joi');

// Validation schemas
const issueSchema = Joi.object({
  title: Joi.string().max(500).required(),
  description: Joi.string().max(10000).required(),
  site: Joi.string().max(200).required(),
  severity: Joi.string().valid('minor', 'major', 'critical').required(),
  status: Joi.string().valid('open', 'in_progress', 'resolved').required()
});

const issueUpdateSchema = Joi.object({
  title: Joi.string().max(500),
  description: Joi.string().max(10000),
  site: Joi.string().max(200),
  severity: Joi.string().valid('minor', 'major', 'critical'),
  status: Joi.string().valid('open', 'in_progress', 'resolved')
}).min(1); // At least one field required

module.exports = {
  issueSchema,
  issueUpdateSchema
};
```

### Step 2: Create Validation Middleware

Create `server/src/middleware/validation.js`:

```javascript
function validateRequest(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });

    if (error) {
      const details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        error: 'Validation failed',
        details
      });
    }

    req.validatedBody = value;
    next();
  };
}

module.exports = { validateRequest };
```

### Step 3: Create Issues Routes

Create `server/src/routes/issues.js`:

```javascript
const express = require('express');
const { pool } = require('../config/database');
const { issueSchema, issueUpdateSchema } = require('../models/issue');
const { validateRequest } = require('../middleware/validation');

const router = express.Router();

// CREATE: POST /issues
router.post('/', validateRequest(issueSchema), async (req, res, next) => {
  const { title, description, site, severity, status } = req.validatedBody;

  try {
    const result = await pool.query(
      `INSERT INTO issues (title, description, site, severity, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [title, description, site, severity, status]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// READ: GET /issues/:id
router.get('/:id', async (req, res, next) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'SELECT * FROM issues WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Issue not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// LIST: GET /issues
router.get('/', async (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const pageSize = parseInt(req.query.pageSize) || 20;
  const offset = (page - 1) * pageSize;

  try {
    // Get total count
    const countResult = await pool.query('SELECT COUNT(*) FROM issues');
    const total = parseInt(countResult.rows[0].count);

    // Get paginated data
    const dataResult = await pool.query(
      'SELECT * FROM issues ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [pageSize, offset]
    );

    res.json({
      issues: dataResult.rows,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    next(error);
  }
});

// UPDATE: PUT /issues/:id
router.put('/:id', validateRequest(issueUpdateSchema), async (req, res, next) => {
  const { id } = req.params;
  const updates = req.validatedBody;

  const fields = Object.keys(updates);
  const values = Object.values(updates);

  if (fields.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  // Build SET clause dynamically
  const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');

  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Lock row for update (concurrent write protection)
      const lockResult = await client.query(
        'SELECT * FROM issues WHERE id = $1 FOR UPDATE',
        [id]
      );

      if (lockResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Issue not found' });
      }

      // Perform update
      const updateResult = await client.query(
        `UPDATE issues SET ${setClause} WHERE id = $1 RETURNING *`,
        [id, ...values]
      );

      await client.query('COMMIT');
      res.json(updateResult.rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
});

// DELETE: DELETE /issues/:id
router.delete('/:id', async (req, res, next) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'DELETE FROM issues WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Issue not found' });
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
```

### Step 4: Register Routes in app.js

Edit `server/src/app.js`, add after existing routes:

```javascript
const issuesRouter = require('./routes/issues');

// Existing routes
app.use('/health', healthRouter);

// New routes
app.use('/issues', issuesRouter);
```

## Phase 4: Testing (1 hour)

### Step 1: Create Integration Tests

Create `server/tests/integration/issues.test.js`:

```javascript
const request = require('supertest');
const app = require('../../src/app');
const { pool } = require('../../src/config/database');

describe('Issues API', () => {
  beforeAll(async () => {
    // Clear issues table before tests
    await pool.query('DELETE FROM issues');
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('POST /issues', () => {
    it('should create a new issue', async () => {
      const response = await request(app)
        .post('/issues')
        .send({
          title: 'Test issue',
          description: 'Test description',
          site: 'Test Hospital',
          severity: 'minor',
          status: 'open'
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe('Test issue');
    });

    it('should reject missing required fields', async () => {
      await request(app)
        .post('/issues')
        .send({ title: 'Only title' })
        .expect(400);
    });
  });

  describe('GET /issues/:id', () => {
    it('should retrieve an issue by ID', async () => {
      // Create issue first
      const createResponse = await request(app)
        .post('/issues')
        .send({
          title: 'Retrieve test',
          description: 'Description',
          site: 'Hospital',
          severity: 'major',
          status: 'open'
        });

      const issueId = createResponse.body.id;

      // Retrieve it
      const response = await request(app)
        .get(`/issues/${issueId}`)
        .expect(200);

      expect(response.body.id).toBe(issueId);
    });

    it('should return 404 for non-existent issue', async () => {
      await request(app)
        .get('/issues/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });
  });

  // Add more tests for LIST, UPDATE, DELETE...
});
```

### Step 2: Run Tests

```bash
npm test -- issues.test.js
```

### Step 3: Manual Testing with curl

```bash
# Create an issue
curl -X POST http://localhost:3000/issues \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test issue",
    "description": "This is a test",
    "site": "Boston General",
    "severity": "minor",
    "status": "open"
  }'

# List issues
curl http://localhost:3000/issues

# Get specific issue (replace ID)
curl http://localhost:3000/issues/YOUR_UUID_HERE

# Update issue
curl -X PUT http://localhost:3000/issues/YOUR_UUID_HERE \
  -H "Content-Type: application/json" \
  -d '{"status": "in_progress"}'

# Delete issue
curl -X DELETE http://localhost:3000/issues/YOUR_UUID_HERE
```

## Phase 5: AWS Deployment Testing (30 minutes)

### Step 1: Deploy to Existing AWS Infrastructure

```bash
# Use redeploy script from Milestone 1
./deploy/redeploy-aws.sh
```

### Step 2: Run Migration on AWS RDS

```bash
# SSH to EC2
ssh -i trial-issues-keypair.pem ec2-user@YOUR_EC2_IP

# Run migration
cd ~/espresso/server
psql -h YOUR_RDS_ENDPOINT -U postgres -d trial_issues -f migrations/001_create_issues_table.sql

# Restart app
pm2 restart trial-issues-api
```

### Step 3: Test Against AWS

```bash
# Replace EC2_IP with your actual IP
curl -X POST http://EC2_IP:3000/issues \
  -H "Content-Type: application/json" \
  -d '{
    "title": "AWS test issue",
    "description": "Testing on RDS",
    "site": "Remote site",
    "severity": "critical",
    "status": "open"
  }'

# Verify data persists
curl http://EC2_IP:3000/issues
```

## Checklist

- [ ] Database migration created and run locally
- [ ] Issues table exists with correct schema
- [ ] Joi installed as dependency
- [ ] Issue model with validation schemas created
- [ ] Validation middleware created
- [ ] Issues routes implemented (CREATE, READ, LIST, UPDATE, DELETE)
- [ ] Routes registered in app.js
- [ ] Integration tests written and passing
- [ ] Manual testing with curl successful
- [ ] Code deployed to AWS
- [ ] Migration run on AWS RDS
- [ ] CRUD operations work against live RDS
- [ ] Data persists after app restart

## Troubleshooting

**Database connection errors**:
- Verify `.env` file has correct `DB_*` credentials
- Check PostgreSQL is running: `psql -U postgres -l`

**Validation errors not showing details**:
- Ensure Joi validation has `abortEarly: false`
- Check middleware is registered before routes

**404 on /issues endpoint**:
- Verify routes are registered in `app.js`
- Check route path: `app.use('/issues', issuesRouter)`

**SELECT FOR UPDATE timeout**:
- Check for unclosed transactions
- Verify `client.release()` is always called

## Success Criteria

- ✅ Create issue returns 201 with generated UUID
- ✅ Read issue by ID returns all fields
- ✅ List issues returns paginated results with metadata
- ✅ Update issue changes fields and updates updated_at
- ✅ Delete issue returns 204 and subsequent GET returns 404
- ✅ Validation rejects invalid input with clear error messages
- ✅ All operations work on both local PostgreSQL and AWS RDS
- ✅ Concurrent updates don't cause data corruption
