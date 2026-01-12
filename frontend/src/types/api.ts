import type { Issue } from './issue';

/**
 * Pagination metadata from list endpoints
 */
export interface Pagination {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Response from GET /issues
 */
export interface IssueListResponse {
  issues: Issue[];
  pagination: Pagination;
}

/**
 * Response from GET /issues/dashboard
 */
export interface DashboardResponse {
  statusCounts: {
    open: number;
    in_progress: number;
    resolved: number;
  };
  severityCounts: {
    minor: number;
    major: number;
    critical: number;
  };
}

/**
 * Response from POST /issues/import
 */
export interface ImportResponse {
  message: string;
  count: number;
}

/**
 * Error response structure from API
 */
export interface ApiErrorResponse {
  error: string;
  details?: Array<{
    field?: string;
    row?: number;
    message: string;
  }>;
}

/**
 * API query parameters for issue list
 */
export interface IssueListParams {
  q?: string;
  status?: string;
  severity?: string;
  page?: number;
  pageSize?: number;
}
