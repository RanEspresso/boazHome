# Quickstart: Search, Filtering & Analytics

**Feature**: 003-search-filter-analytics
**Prerequisites**: Milestone 2 (CRUD API) must be complete and working

## Setup

### 1. Install New Dependencies

```bash
cd server
npm install csv-parse multer
```

### 2. Run Database Migration

```bash
# Local PostgreSQL
psql -U postgres -d trial_issue_log -f migrations/002_add_fts_index.sql

# AWS RDS (via SSH tunnel or direct connection)
psql -h <rds-endpoint> -U postgres -d trial_issue_log -f migrations/002_add_fts_index.sql
```

### 3. Start the Server

```bash
npm run dev  # Development with nodemon
# or
npm start    # Production
```

## API Usage Examples

### Search Issues

```bash
# Search for "consent" in issue titles
curl "http://localhost:3000/issues?q=consent"

# Search with pagination
curl "http://localhost:3000/issues?q=blood&page=1&pageSize=10"
```

### Filter Issues

```bash
# Filter by status
curl "http://localhost:3000/issues?status=open"

# Filter by severity
curl "http://localhost:3000/issues?severity=critical"

# Combined filters
curl "http://localhost:3000/issues?status=open&severity=critical"
```

### Search + Filter Combined

```bash
# Search "consent" among open issues only
curl "http://localhost:3000/issues?q=consent&status=open"

# Search "blood" with critical severity, page 2
curl "http://localhost:3000/issues?q=blood&severity=critical&page=2&pageSize=5"
```

### Dashboard Aggregations

```bash
# Get counts by status and severity
curl "http://localhost:3000/issues/dashboard"
```

**Response:**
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

### CSV Import

```bash
# Import issues from CSV file
curl -X POST "http://localhost:3000/issues/import" \
  -F "file=@issues.csv"
```

**Sample CSV (issues.csv):**
```csv
title,description,site,severity,status
Missing consent form,Consent form not in file for patient 003,Site-101,major,open
Late visit,Visit week 4 occurred on week 6,Site-202,minor,in_progress
Drug temp excursion,IP stored above max temp for 6 hours,Site-101,critical,open
Unblinded email,Coordinator emailed treatment arm to CRA,Site-303,major,resolved
```

## Expected Responses

### Successful Search Response (200 OK)

```json
{
  "issues": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Missing consent form",
      "description": "Consent form not in file for patient 003",
      "site": "Site-101",
      "severity": "major",
      "status": "open",
      "created_at": "2025-05-01T09:00:00.000Z",
      "updated_at": "2025-05-01T09:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1
  }
}
```

### CSV Import Success (201 Created)

```json
{
  "message": "Successfully imported 4 issues",
  "count": 4
}
```

### CSV Import Validation Error (400 Bad Request)

```json
{
  "error": "CSV validation failed",
  "details": [
    {
      "row": 3,
      "field": "severity",
      "message": "must be one of [minor, major, critical]"
    },
    {
      "row": 5,
      "field": "title",
      "message": "is required"
    }
  ]
}
```

## Verification Checklist

After implementation, verify each feature:

- [ ] **Search**: `?q=consent` returns only issues with "consent" in title
- [ ] **Partial Match**: `?q=blood` returns "Blood pressure error"
- [ ] **Status Filter**: `?status=open` returns only open issues
- [ ] **Severity Filter**: `?severity=critical` returns only critical issues
- [ ] **Combined Filters**: `?status=open&severity=critical` returns critical AND open
- [ ] **Search + Filter**: `?q=consent&status=open` works correctly
- [ ] **Pagination**: `?page=2&pageSize=5` returns correct page
- [ ] **Dashboard**: Counts match actual database totals
- [ ] **CSV Import**: Valid file imports all rows
- [ ] **CSV Validation**: Invalid file returns row-level errors
- [ ] **Empty Search**: `?q=` returns all issues
- [ ] **No Results**: Valid filters returning 0 issues shows empty array (not error)

## AWS Deployment Testing

After deploying migration to AWS RDS:

```bash
# Replace with your EC2 public IP
export API_URL="http://<ec2-ip>:3000"

# Test search
curl "$API_URL/issues?q=consent"

# Test dashboard
curl "$API_URL/issues/dashboard"

# Test CSV import
curl -X POST "$API_URL/issues/import" -F "file=@issues.csv"
```

## Common Issues

### Search returns no results

1. Check if FTS index was created: `\d issues` should show `title_search` column
2. Verify data exists: `SELECT COUNT(*) FROM issues;`
3. Test FTS directly: `SELECT * FROM issues WHERE title_search @@ plainto_tsquery('english', 'consent');`

### CSV import fails

1. Check file encoding is UTF-8
2. Verify headers match exactly: `title,description,site,severity,status`
3. Check enum values are lowercase: `minor`, `major`, `critical`, `open`, `in_progress`, `resolved`
4. Ensure no extra whitespace in values

### Dashboard returns zeros

1. Verify issues exist in database
2. Check GROUP BY query manually: `SELECT status, COUNT(*) FROM issues GROUP BY status;`
