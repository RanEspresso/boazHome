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
