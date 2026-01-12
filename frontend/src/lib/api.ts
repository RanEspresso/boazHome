import type {
  Issue,
  IssueFormData
} from '@/types/issue';
import type {
  IssueListResponse,
  DashboardResponse,
  ImportResponse,
  ApiErrorResponse,
  IssueListParams
} from '@/types/api';

/**
 * Custom API error class with error type helpers
 */
export class ApiError extends Error {
  status: number;
  response: ApiErrorResponse;

  constructor(status: number, response: ApiErrorResponse) {
    super(response.error);
    this.name = 'ApiError';
    this.status = status;
    this.response = response;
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

  get details() {
    return this.response.details || [];
  }
}

/**
 * Base request helper with error handling
 */
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(endpoint, {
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

/**
 * Get user-friendly error message from API error
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.isValidationError && error.details.length > 0) {
      return error.details.map(d => d.message).join(', ');
    }
    if (error.isNotFound) {
      return 'The requested resource was not found';
    }
    if (error.isServerError) {
      return 'An unexpected server error occurred. Please try again.';
    }
    return error.message;
  }
  if (error instanceof Error) {
    if (error.message.includes('fetch')) {
      return 'Unable to connect to server. Please check your connection.';
    }
    return error.message;
  }
  return 'An unexpected error occurred';
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * GET /health
 * Check backend health
 */
export async function checkHealth(): Promise<{ status: string; database: string }> {
  return request('/health');
}

/**
 * GET /issues
 * List issues with search, filters, and pagination
 */
export async function listIssues(params?: IssueListParams): Promise<IssueListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.q) searchParams.set('q', params.q);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.severity) searchParams.set('severity', params.severity);
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.pageSize) searchParams.set('pageSize', String(params.pageSize));

  const query = searchParams.toString();
  return request(`/issues${query ? `?${query}` : ''}`);
}

/**
 * GET /issues/:id
 * Get single issue by ID
 */
export async function getIssue(id: string): Promise<Issue> {
  return request(`/issues/${id}`);
}

/**
 * POST /issues
 * Create new issue
 */
export async function createIssue(data: IssueFormData): Promise<Issue> {
  return request('/issues', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * PUT /issues/:id
 * Update existing issue
 */
export async function updateIssue(id: string, data: Partial<IssueFormData>): Promise<Issue> {
  return request(`/issues/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/**
 * DELETE /issues/:id
 * Delete issue
 */
export async function deleteIssue(id: string): Promise<void> {
  return request(`/issues/${id}`, {
    method: 'DELETE',
  });
}

/**
 * GET /issues/dashboard
 * Get aggregate counts
 */
export async function getDashboard(): Promise<DashboardResponse> {
  return request('/issues/dashboard');
}

/**
 * POST /issues/import
 * Import issues from CSV file
 */
export async function importCSV(file: File): Promise<ImportResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/issues/import', {
    method: 'POST',
    body: formData,
    // Note: Don't set Content-Type header - browser sets it with boundary
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new ApiError(response.status, errorBody);
  }

  return response.json();
}
