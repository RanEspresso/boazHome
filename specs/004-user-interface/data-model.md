# Data Model: User Interface & Interactions

**Feature**: 004-user-interface
**Date**: 2026-01-08
**Purpose**: Define frontend TypeScript types, state shapes, and data flow

## Core Types

### Issue Entity

```typescript
// src/types/issue.ts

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
  id: string;                    // UUID from database
  title: string;                 // Max 500 chars
  description: string;           // Max 10000 chars
  site: string;                  // Max 200 chars
  severity: Severity;
  status: Status;
  created_at: string;            // ISO 8601 timestamp
  updated_at: string;            // ISO 8601 timestamp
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
```

### API Response Types

```typescript
// src/types/api.ts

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
export interface ApiError {
  error: string;
  details?: Array<{
    field?: string;
    row?: number;
    message: string;
  }>;
}
```

### State Types

```typescript
// src/types/state.ts

/**
 * Filter state for issue list
 * Used by SearchInput and FilterDropdowns components
 */
export interface FilterState {
  search: string;              // Full-text search query (FR-024)
  status: Status | null;       // Status filter (FR-028)
  severity: Severity | null;   // Severity filter (FR-029)
}

/**
 * Modal state for create/edit/delete dialogs
 */
export interface ModalState {
  createOpen: boolean;
  editOpen: boolean;
  deleteOpen: boolean;
  editingIssue: Issue | null;   // Issue being edited
  deletingIssue: Issue | null;  // Issue to delete
}

/**
 * Loading states for async operations
 */
export interface LoadingState {
  list: boolean;        // Loading issue list
  dashboard: boolean;   // Loading dashboard counts
  create: boolean;      // Creating issue
  update: boolean;      // Updating issue
  delete: boolean;      // Deleting issue
  import: boolean;      // Importing CSV
}

/**
 * Application-wide state shape
 */
export interface AppState {
  // Data
  issues: Issue[];
  pagination: Pagination;
  dashboard: DashboardResponse;

  // UI State
  filters: FilterState;
  modals: ModalState;
  loading: LoadingState;

  // Error handling
  error: string | null;
}
```

## Validation Schemas (Zod)

```typescript
// src/lib/schemas.ts

import { z } from 'zod';

/**
 * Severity enum schema
 * Validates against allowed values (FR-014)
 */
export const severitySchema = z.enum(['minor', 'major', 'critical'], {
  errorMap: () => ({ message: 'Severity must be minor, major, or critical' })
});

/**
 * Status enum schema
 * Validates against allowed values (FR-015)
 */
export const statusSchema = z.enum(['open', 'in_progress', 'resolved'], {
  errorMap: () => ({ message: 'Status must be open, in_progress, or resolved' })
});

/**
 * Issue form validation schema
 * Matches server-side Joi validation from Milestone 2
 */
export const issueFormSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(500, 'Title must be 500 characters or less'),
  description: z
    .string()
    .min(1, 'Description is required')
    .max(10000, 'Description must be 10,000 characters or less'),
  site: z
    .string()
    .min(1, 'Site is required')
    .max(200, 'Site must be 200 characters or less'),
  severity: severitySchema,
  status: statusSchema
});

export type IssueFormSchema = z.infer<typeof issueFormSchema>;
```

## Component Props Interfaces

```typescript
// src/types/components.ts

import { Issue, Severity, Status, Pagination, FilterState } from './index';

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
  initialValues?: Issue;          // Prefill for edit mode
  onSubmit: (data: IssueFormData) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

/**
 * IssueFormDialog component props
 */
export interface IssueFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  issue?: Issue;                   // Edit mode if provided
  onSuccess: () => void;           // Refresh list after save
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
 * Pagination component props (extends shadcn)
 */
export interface PaginationProps {
  pagination: Pagination;
  onPageChange: (page: number) => void;
}

/**
 * CSVImportButton component props
 */
export interface CSVImportButtonProps {
  onSuccess: () => void;           // Refresh list after import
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
```

## Custom Hooks Interfaces

```typescript
// src/types/hooks.ts

import { Issue, Pagination, FilterState, DashboardResponse, IssueFormData } from './index';

/**
 * Return type for useIssues hook
 */
export interface UseIssuesReturn {
  issues: Issue[];
  pagination: Pagination;
  loading: boolean;
  error: string | null;
  filters: FilterState;
  setSearch: (search: string) => void;
  setStatusFilter: (status: Status | null) => void;
  setSeverityFilter: (severity: Severity | null) => void;
  setPage: (page: number) => void;
  refetch: () => Promise<void>;
  createIssue: (data: IssueFormData) => Promise<Issue>;
  updateIssue: (id: string, data: Partial<IssueFormData>) => Promise<Issue>;
  deleteIssue: (id: string) => Promise<void>;
}

/**
 * Return type for useDashboard hook
 */
export interface UseDashboardReturn {
  data: DashboardResponse | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Return type for useDebounce hook
 */
export type UseDebounceReturn<T> = T;
```

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                           App Component                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐    ┌───────────────┐    ┌────────────────────┐   │
│  │  useIssues   │    │ useDashboard  │    │  Modal State       │   │
│  │  - issues[]  │    │ - statusCounts│    │  - createOpen      │   │
│  │  - pagination│    │ - severityCnts│    │  - editOpen        │   │
│  │  - filters   │    │               │    │  - deleteOpen      │   │
│  │  - loading   │    │               │    │  - editingIssue    │   │
│  └──────┬───────┘    └───────┬───────┘    └────────┬───────────┘   │
│         │                    │                      │               │
│         ▼                    ▼                      ▼               │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                     Render Tree                                │  │
│  │  ┌─────────┐                                                   │  │
│  │  │ Header  │ ◄─── "Trial Issue Log" title                     │  │
│  │  └─────────┘                                                   │  │
│  │  ┌─────────────────────────────────────────────────────────┐  │  │
│  │  │ Dashboard ◄─── statusCounts, severityCounts            │  │  │
│  │  │  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ │  │  │
│  │  │  │Open  │ │InProg│ │Reslvd│ │Minor │ │Major │ │Critcl│ │  │  │
│  │  │  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘ └──────┘ │  │  │
│  │  └─────────────────────────────────────────────────────────┘  │  │
│  │  ┌─────────────────────────────────────────────────────────┐  │  │
│  │  │ Toolbar ◄─── filters, onFilter callbacks                │  │  │
│  │  │  ┌───────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌─────┐│  │  │
│  │  │  │SearchInput│ │Status  │ │Severity│ │+New    │ │CSV  ││  │  │
│  │  │  └───────────┘ └────────┘ └────────┘ └────────┘ └─────┘│  │  │
│  │  └─────────────────────────────────────────────────────────┘  │  │
│  │  ┌─────────────────────────────────────────────────────────┐  │  │
│  │  │ IssueTable ◄─── issues[], onEdit, onDelete              │  │  │
│  │  │  ┌─────────────────────────────────────────────────────┐│  │  │
│  │  │  │ Table rows with Badge(severity), Badge(status)      ││  │  │
│  │  │  └─────────────────────────────────────────────────────┘│  │  │
│  │  └─────────────────────────────────────────────────────────┘  │  │
│  │  ┌─────────────────────────────────────────────────────────┐  │  │
│  │  │ Pagination ◄─── pagination, onPageChange               │  │  │
│  │  └─────────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ Modals (rendered at root, controlled by modal state)         │  │
│  │  ┌──────────────────┐  ┌───────────────────────────────────┐ │  │
│  │  │ IssueFormDialog  │  │ DeleteConfirmDialog               │ │  │
│  │  │ (create/edit)    │  │ (confirm delete)                  │ │  │
│  │  └──────────────────┘  └───────────────────────────────────┘ │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

## State Updates Flow

### Create Issue
```
User clicks "New Issue"
  → setCreateOpen(true)
  → Dialog opens with empty form
  → User fills form, clicks Submit
  → form validates with Zod
  → createIssue(formData) calls POST /issues
  → On success: refetch issues, refetch dashboard, close dialog
  → Toast: "Issue created successfully"
```

### Edit Issue
```
User clicks Edit icon on row
  → setEditingIssue(issue), setEditOpen(true)
  → Dialog opens with pre-filled form
  → User modifies fields, clicks Save
  → form validates with Zod
  → updateIssue(id, formData) calls PUT /issues/:id
  → On success: refetch issues, refetch dashboard, close dialog
  → Toast: "Issue updated successfully"
```

### Delete Issue
```
User clicks Delete icon on row
  → setDeletingIssue(issue), setDeleteOpen(true)
  → AlertDialog opens with confirmation
  → User clicks Confirm
  → deleteIssue(id) calls DELETE /issues/:id
  → On success: refetch issues, refetch dashboard, close dialog
  → Toast: "Issue deleted"
```

### Search/Filter
```
User types in search box
  → setSearch(value) updates local state
  → useDebounce waits 300ms
  → Debounced value triggers useEffect
  → fetchIssues with new query params
  → Pagination resets to page 1

User selects status/severity filter
  → setStatusFilter/setSeverityFilter updates state
  → useEffect triggers immediately (no debounce)
  → fetchIssues with new query params
  → Pagination resets to page 1
```

### CSV Import
```
User clicks Import CSV button
  → File picker opens
  → User selects file
  → setImportLoading(true)
  → POST /issues/import with FormData
  → On success: refetch issues, refetch dashboard
  → Toast: "X issues imported successfully"
  → On error: show error details in toast/dialog
```

## Default Values

```typescript
// Initial filter state
const DEFAULT_FILTERS: FilterState = {
  search: '',
  status: null,
  severity: null
};

// Initial pagination
const DEFAULT_PAGINATION: Pagination = {
  total: 0,
  page: 1,
  pageSize: 20,
  totalPages: 0
};

// Initial dashboard
const DEFAULT_DASHBOARD: DashboardResponse = {
  statusCounts: { open: 0, in_progress: 0, resolved: 0 },
  severityCounts: { minor: 0, major: 0, critical: 0 }
};

// Initial modal state
const DEFAULT_MODALS: ModalState = {
  createOpen: false,
  editOpen: false,
  deleteOpen: false,
  editingIssue: null,
  deletingIssue: null
};
```
