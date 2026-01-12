import type { Issue, Severity, Status } from './issue';
import type { Pagination, DashboardResponse } from './api';

/**
 * Filter state for issue list
 * Used by SearchInput and FilterDropdowns components
 */
export interface FilterState {
  search: string;
  status: Status | null;
  severity: Severity | null;
}

/**
 * Modal state for create/edit/delete dialogs
 */
export interface ModalState {
  createOpen: boolean;
  editOpen: boolean;
  deleteOpen: boolean;
  editingIssue: Issue | null;
  deletingIssue: Issue | null;
}

/**
 * Loading states for async operations
 */
export interface LoadingState {
  list: boolean;
  dashboard: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
  import: boolean;
}

/**
 * Application-wide state shape
 */
export interface AppState {
  issues: Issue[];
  pagination: Pagination;
  dashboard: DashboardResponse;
  filters: FilterState;
  modals: ModalState;
  loading: LoadingState;
  error: string | null;
}

/**
 * Default filter state
 */
export const DEFAULT_FILTERS: FilterState = {
  search: '',
  status: null,
  severity: null
};

/**
 * Default pagination
 */
export const DEFAULT_PAGINATION: Pagination = {
  total: 0,
  page: 1,
  pageSize: 20,
  totalPages: 0
};

/**
 * Default dashboard
 */
export const DEFAULT_DASHBOARD: DashboardResponse = {
  statusCounts: { open: 0, in_progress: 0, resolved: 0 },
  severityCounts: { minor: 0, major: 0, critical: 0 }
};
