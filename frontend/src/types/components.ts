import type { Issue, Severity, Status } from './issue';
import type { Pagination } from './api';

/**
 * Dashboard component props
 */
export interface DashboardProps {
  statusCounts: { open: number; in_progress: number; resolved: number };
  severityCounts: { minor: number; major: number; critical: number };
  loading?: boolean;
}

/**
 * IssueTable component props
 */
export interface IssueTableProps {
  issues: Issue[];
  loading?: boolean;
  onEdit: (issue: Issue) => void;
  onDelete: (issue: Issue) => void;
}

/**
 * IssueForm component props
 */
export interface IssueFormProps {
  initialValues?: Issue;
  onSubmit: (data: import('./issue').IssueFormData) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

/**
 * IssueFormDialog component props
 */
export interface IssueFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  issue?: Issue;
  onSuccess: () => void;
}

/**
 * DeleteConfirmDialog component props
 */
export interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  issue: Issue | null;
  onConfirm: () => Promise<void>;
  loading?: boolean;
}

/**
 * SearchInput component props
 */
export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

/**
 * FilterDropdowns component props
 */
export interface FilterDropdownsProps {
  statusFilter: Status | null;
  severityFilter: Severity | null;
  onStatusChange: (status: Status | null) => void;
  onSeverityChange: (severity: Severity | null) => void;
}

/**
 * Pagination component props
 */
export interface PaginationProps {
  pagination: Pagination;
  onPageChange: (page: number) => void;
}

/**
 * CSVImportButton component props
 */
export interface CSVImportButtonProps {
  onSuccess: () => void;
}

/**
 * EmptyState component props
 */
export interface EmptyStateProps {
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}
