import { useState, useEffect, useCallback } from "react"
import { Header, EmptyState } from "@/components/layout"
import {
  IssueTable,
  SearchInput,
  FilterDropdowns,
  Pagination,
  CreateIssueDialog,
  EditIssueDialog,
  DeleteIssueDialog,
  CSVImportDialog,
} from "@/components/issues"
import { DashboardCards } from "@/components/dashboard"
import { Toaster } from "@/components/ui/toaster"
import { useToast } from "@/hooks/useToast"
import { useDebounce } from "@/hooks/useDebounce"
import * as api from "@/lib/api"
import type {
  Issue,
  FilterState,
  Severity,
  Status,
  IssueFormData,
  DashboardResponse,
} from "@/types"
import { DEFAULT_FILTERS, DEFAULT_DASHBOARD } from "@/types"

type View = "list" | "dashboard"

function App() {
  // View state
  const [view, setView] = useState<View>("list")

  // Data state
  const [issues, setIssues] = useState<Issue[]>([])
  const [dashboard, setDashboard] = useState<DashboardResponse>(DEFAULT_DASHBOARD)
  const [loading, setLoading] = useState(true)
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0 })

  // Modal state
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null)

  // Loading states for operations
  const [isCreating, setIsCreating] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const { toast } = useToast()

  // Debounce search input to avoid excessive API calls
  const debouncedSearch = useDebounce(filters.search, 300)

  const fetchIssues = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.listIssues({
        page: pagination.page,
        pageSize: pagination.pageSize,
        q: debouncedSearch || undefined,
        severity: filters.severity || undefined,
        status: filters.status || undefined,
      })
      setIssues(response.issues)
      setPagination((prev) => ({
        ...prev,
        total: response.pagination.total,
      }))
    } catch (err) {
      const message = api.getErrorMessage(err)
      setError(message)
      toast({
        variant: "destructive",
        title: "Error",
        description: message,
      })
    } finally {
      setLoading(false)
    }
  }, [pagination.page, pagination.pageSize, debouncedSearch, filters.severity, filters.status, toast])

  const fetchDashboard = useCallback(async () => {
    setDashboardLoading(true)
    try {
      const data = await api.getDashboard()
      setDashboard(data)
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: api.getErrorMessage(err),
      })
    } finally {
      setDashboardLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchIssues()
  }, [fetchIssues])

  useEffect(() => {
    if (view === "dashboard") {
      fetchDashboard()
    }
  }, [view, fetchDashboard])

  // Reset to page 1 when filters change
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }))
  }, [debouncedSearch, filters.severity, filters.status])

  // Create issue handler
  const handleCreateIssue = async (data: IssueFormData) => {
    setIsCreating(true)
    try {
      await api.createIssue(data)
      setCreateDialogOpen(false)
      toast({
        variant: "success",
        title: "Success",
        description: "Issue created successfully",
      })
      fetchIssues()
      if (view === "dashboard") {
        fetchDashboard()
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: api.getErrorMessage(err),
      })
    } finally {
      setIsCreating(false)
    }
  }

  // Edit issue handler
  const handleUpdateIssue = async (data: IssueFormData) => {
    if (!selectedIssue) return
    setIsUpdating(true)
    try {
      await api.updateIssue(selectedIssue.id, data)
      setEditDialogOpen(false)
      setSelectedIssue(null)
      toast({
        variant: "success",
        title: "Success",
        description: "Issue updated successfully",
      })
      fetchIssues()
      if (view === "dashboard") {
        fetchDashboard()
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: api.getErrorMessage(err),
      })
    } finally {
      setIsUpdating(false)
    }
  }

  // Delete issue handler
  const handleDeleteIssue = async () => {
    if (!selectedIssue) return
    setIsDeleting(true)
    try {
      await api.deleteIssue(selectedIssue.id)
      setDeleteDialogOpen(false)
      setSelectedIssue(null)
      toast({
        variant: "success",
        title: "Success",
        description: "Issue deleted successfully",
      })
      fetchIssues()
      if (view === "dashboard") {
        fetchDashboard()
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: api.getErrorMessage(err),
      })
    } finally {
      setIsDeleting(false)
    }
  }

  // Resolve issue handler (inline action)
  const handleResolveIssue = async (issue: Issue) => {
    try {
      await api.updateIssue(issue.id, {
        title: issue.title,
        description: issue.description,
        site: issue.site,
        severity: issue.severity,
        status: "resolved",
      })
      toast({
        variant: "success",
        title: "Success",
        description: "Issue marked as resolved",
      })
      fetchIssues()
      if (view === "dashboard") {
        fetchDashboard()
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: api.getErrorMessage(err),
      })
    }
  }

  // CSV import handler
  const handleImportCSV = async (file: File) => {
    const result = await api.importCSV(file)
    fetchIssues()
    if (view === "dashboard") {
      fetchDashboard()
    }
    return result
  }

  const openCreateDialog = () => {
    setCreateDialogOpen(true)
  }

  const openEditDialog = (issue: Issue) => {
    setSelectedIssue(issue)
    setEditDialogOpen(true)
  }

  const openDeleteDialog = (issue: Issue) => {
    setSelectedIssue(issue)
    setDeleteDialogOpen(true)
  }

  const openImportDialog = () => {
    setImportDialogOpen(true)
  }

  const handleSearchChange = (value: string) => {
    setFilters((prev) => ({ ...prev, search: value }))
  }

  const handleSeverityChange = (value: Severity | null) => {
    setFilters((prev) => ({ ...prev, severity: value }))
  }

  const handleStatusChange = (value: Status | null) => {
    setFilters((prev) => ({ ...prev, status: value }))
  }

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }))
  }

  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS)
    setPagination((prev) => ({ ...prev, page: 1 }))
  }

  const hasFiltersApplied =
    filters.search !== "" || filters.severity !== null || filters.status !== null

  return (
    <div className="min-h-screen bg-background">
      <Header
        onCreateIssue={openCreateDialog}
        onImportCSV={openImportDialog}
        view={view}
        onViewChange={setView}
      />

      <main className="container mx-auto px-4 py-6">
        {view === "dashboard" ? (
          <DashboardCards data={dashboard} isLoading={dashboardLoading} />
        ) : (
          <>
            {/* Filter controls */}
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <SearchInput value={filters.search} onChange={handleSearchChange} />
              <FilterDropdowns
                severity={filters.severity}
                status={filters.status}
                onSeverityChange={handleSeverityChange}
                onStatusChange={handleStatusChange}
              />
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-muted-foreground">Loading issues...</div>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-destructive">{error}</div>
              </div>
            ) : issues.length === 0 ? (
              <EmptyState
                type={hasFiltersApplied ? "no-results" : "no-issues"}
                onCreateIssue={openCreateDialog}
                onClearFilters={hasFiltersApplied ? handleClearFilters : undefined}
              />
            ) : (
              <>
                <IssueTable
                  issues={issues}
                  onEdit={openEditDialog}
                  onDelete={openDeleteDialog}
                  onResolve={handleResolveIssue}
                />
                <Pagination
                  page={pagination.page}
                  pageSize={pagination.pageSize}
                  total={pagination.total}
                  onPageChange={handlePageChange}
                />
              </>
            )}
          </>
        )}
      </main>

      {/* Dialogs */}
      <CreateIssueDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreateIssue}
        isSubmitting={isCreating}
      />

      <EditIssueDialog
        issue={selectedIssue}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSubmit={handleUpdateIssue}
        isSubmitting={isUpdating}
      />

      <DeleteIssueDialog
        issue={selectedIssue}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteIssue}
        isDeleting={isDeleting}
      />

      <CSVImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImport={handleImportCSV}
      />

      <Toaster />
    </div>
  )
}

export default App
