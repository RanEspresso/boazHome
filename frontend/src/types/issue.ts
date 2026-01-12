/**
 * Severity levels for clinical trial issues
 * Maps to FR-005 badge colors: minor (gray), major (amber), critical (red)
 */
export type Severity = 'minor' | 'major' | 'critical';

/**
 * Status lifecycle for issues
 * Maps to FR-006 badge colors: open (blue), in_progress (yellow), resolved (green)
 */
export type Status = 'open' | 'in_progress' | 'resolved';

/**
 * Issue entity from API
 * Matches backend PostgreSQL schema from Milestone 2
 */
export interface Issue {
  id: string;
  title: string;
  description: string;
  site: string;
  severity: Severity;
  status: Status;
  created_at: string;
  updated_at: string;
}

/**
 * Form data for creating/updating issues
 * Excludes id and timestamps (server-managed)
 */
export interface IssueFormData {
  title: string;
  description: string;
  site: string;
  severity: Severity;
  status: Status;
}
