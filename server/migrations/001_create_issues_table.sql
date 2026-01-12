 -- Migration 001: Create issues table with ENUM types
-- Feature: Core Issue Data Operations (002-issue-crud)
-- Date: 2026-01-08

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
