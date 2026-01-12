/**
 * API Client Contract for Trial Issue Log Frontend
 *
 * This file defines the TypeScript interface for the backend API.
 * Implementation should follow these type signatures exactly.
 *
 * Backend API Base: http://localhost:3000 (dev) or same-origin (prod)
 */

// ============================================================================
// Type Definitions (shared with components)
// ============================================================================

export type Severity = 'minor' | 'major' | 'critical';
export type Status = 'open' | 'in_progress' | 'resolved';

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

export interface IssueFormData {
  title: string;
  description: string;
  site: string;
  severity: Severity;
  status: Status;
}

export interface Pagination {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface IssueListResponse {
  issues: Issue[];
  pagination: Pagination;
}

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

export interface ImportResponse {
  message: string;
  count: number;
}

export interface ApiErrorDetail {
  field?: string;
  row?: number;
  message: string;
}

export interface ApiErrorResponse {
  error: string;
  details?: ApiErrorDetail[];
}

// ============================================================================
// API Query Parameters
// ============================================================================

export interface IssueListParams {
  /** Full-text search on title field */
  q?: string;
  /** Filter by status */
  status?: Status;
  /** Filter by severity */
  severity?: Severity;
  /** Page number (1-indexed) */
  page?: number;
  /** Items per page (default: 20, max: 100) */
  pageSize?: number;
}

// ============================================================================
// API Client Interface
// ============================================================================

export interface ApiClient {
  /**
   * GET /health
   * Check backend and database health
   */
  checkHealth(): Promise<{ status: string; database: string }>;

  /**
   * GET /issues
   * List issues with search, filters, and pagination
   */
  listIssues(params?: IssueListParams): Promise<IssueListResponse>;

  /**
   * GET /issues/:id
   * Get single issue by ID
   * @throws ApiError with status 404 if not found
   */
  getIssue(id: string): Promise<Issue>;

  /**
   * POST /issues
   * Create new issue
   * @throws ApiError with status 400 for validation errors
   */
  createIssue(data: IssueFormData): Promise<Issue>;

  /**
   * PUT /issues/:id
   * Update existing issue (partial update supported)
   * @throws ApiError with status 404 if not found
   * @throws ApiError with status 400 for validation errors
   */
  updateIssue(id: string, data: Partial<IssueFormData>): Promise<Issue>;

  /**
   * DELETE /issues/:id
   * Permanently delete issue
   * @throws ApiError with status 404 if not found
   */
  deleteIssue(id: string): Promise<void>;

  /**
   * GET /issues/dashboard
   * Get aggregate counts by status and severity
   */
  getDashboard(): Promise<DashboardResponse>;

  /**
   * POST /issues/import
   * Bulk import issues from CSV file
   * @throws ApiError with status 400 for validation errors (includes row details)
   */
  importCSV(file: File): Promise<ImportResponse>;
}

// ============================================================================
// API Error Class
// ============================================================================

export class ApiError extends Error {
  constructor(
    public status: number,
    public response: ApiErrorResponse
  ) {
    super(response.error);
    this.name = 'ApiError';
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isValidationError(): boolean {
    return this.status === 400;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }

  get details(): ApiErrorDetail[] {
    return this.response.details || [];
  }
}

// ============================================================================
// API Client Implementation Template
// ============================================================================

/**
 * Reference implementation for API client
 * Copy to src/lib/api.ts and customize as needed
 */
export function createApiClient(baseUrl: string = ''): ApiClient {
  async function request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const response = await fetch(`${baseUrl}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new ApiError(response.status, errorBody);
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  return {
    checkHealth() {
      return request('/health');
    },

    listIssues(params?: IssueListParams) {
      const searchParams = new URLSearchParams();
      if (params?.q) searchParams.set('q', params.q);
      if (params?.status) searchParams.set('status', params.status);
      if (params?.severity) searchParams.set('severity', params.severity);
      if (params?.page) searchParams.set('page', String(params.page));
      if (params?.pageSize) searchParams.set('pageSize', String(params.pageSize));

      const query = searchParams.toString();
      return request(`/issues${query ? `?${query}` : ''}`);
    },

    getIssue(id: string) {
      return request(`/issues/${id}`);
    },

    createIssue(data: IssueFormData) {
      return request('/issues', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    updateIssue(id: string, data: Partial<IssueFormData>) {
      return request(`/issues/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    deleteIssue(id: string) {
      return request(`/issues/${id}`, {
        method: 'DELETE',
      });
    },

    getDashboard() {
      return request('/issues/dashboard');
    },

    importCSV(file: File) {
      const formData = new FormData();
      formData.append('file', file);

      return fetch(`${baseUrl}/issues/import`, {
        method: 'POST',
        body: formData,
        // Note: Don't set Content-Type header - browser sets it with boundary
      }).then(async (response) => {
        if (!response.ok) {
          const errorBody = await response.json().catch(() => ({ error: 'Unknown error' }));
          throw new ApiError(response.status, errorBody);
        }
        return response.json();
      });
    },
  };
}

// ============================================================================
// API Endpoint Reference
// ============================================================================

/**
 * Backend API Endpoints (from Milestones 1-3)
 *
 * Health Check:
 *   GET /health
 *   Response: { status: "ok", database: "connected" }
 *
 * Issues CRUD:
 *   GET    /issues           - List with search/filter/pagination
 *   GET    /issues/:id       - Get single issue
 *   POST   /issues           - Create issue
 *   PUT    /issues/:id       - Update issue
 *   DELETE /issues/:id       - Delete issue
 *
 * Dashboard:
 *   GET    /issues/dashboard - Aggregate counts
 *
 * CSV Import:
 *   POST   /issues/import    - Bulk import (multipart/form-data)
 *
 * Common Response Codes:
 *   200 - Success
 *   201 - Created
 *   204 - No Content (delete)
 *   400 - Validation Error
 *   404 - Not Found
 *   500 - Server Error
 */
