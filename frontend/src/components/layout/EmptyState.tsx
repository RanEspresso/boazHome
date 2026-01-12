import { Button } from "@/components/ui/button"
import { FileQuestion, Plus, SearchX } from "lucide-react"

interface EmptyStateProps {
  type: "no-issues" | "no-results"
  onCreateIssue?: () => void
  onClearFilters?: () => void
}

export function EmptyState({ type, onCreateIssue, onClearFilters }: EmptyStateProps) {
  if (type === "no-results") {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <SearchX className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">No matching issues</h3>
        <p className="text-sm text-muted-foreground mt-1 mb-4">
          Try adjusting your search or filter criteria
        </p>
        {onClearFilters && (
          <Button variant="outline" onClick={onClearFilters}>
            Clear Filters
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <FileQuestion className="h-12 w-12 text-muted-foreground mb-4" />
      <h3 className="text-lg font-medium">No issues yet</h3>
      <p className="text-sm text-muted-foreground mt-1 mb-4">
        Get started by creating your first issue
      </p>
      {onCreateIssue && (
        <Button onClick={onCreateIssue}>
          <Plus className="mr-2 h-4 w-4" />
          Create Issue
        </Button>
      )}
    </div>
  )
}
