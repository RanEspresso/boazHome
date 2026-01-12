import { Button } from "@/components/ui/button"
import { Plus, Upload, LayoutDashboard, List } from "lucide-react"

interface HeaderProps {
  onCreateIssue?: () => void
  onImportCSV?: () => void
  view?: "list" | "dashboard"
  onViewChange?: (view: "list" | "dashboard") => void
}

export function Header({
  onCreateIssue,
  onImportCSV,
  view = "list",
  onViewChange,
}: HeaderProps) {
  return (
    <header className="border-b bg-background">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Espresso Issue Tracker
            </h1>
            <span className="text-sm text-muted-foreground">
              Clinical Trial Management
            </span>
          </div>
          {onViewChange && (
            <div className="flex items-center gap-1 ml-4 border rounded-lg p-1">
              <Button
                variant={view === "list" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => onViewChange("list")}
              >
                <List className="mr-1 h-4 w-4" />
                Issues
              </Button>
              <Button
                variant={view === "dashboard" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => onViewChange("dashboard")}
              >
                <LayoutDashboard className="mr-1 h-4 w-4" />
                Dashboard
              </Button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onImportCSV && (
            <Button variant="outline" size="sm" onClick={onImportCSV}>
              <Upload className="mr-2 h-4 w-4" />
              Import CSV
            </Button>
          )}
          {onCreateIssue && (
            <Button size="sm" onClick={onCreateIssue}>
              <Plus className="mr-2 h-4 w-4" />
              New Issue
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
