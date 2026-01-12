import type { Issue } from "@/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CheckCircle, Pencil, Trash2 } from "lucide-react"

interface IssueTableProps {
  issues: Issue[]
  onEdit?: (issue: Issue) => void
  onDelete?: (issue: Issue) => void
  onResolve?: (issue: Issue) => void
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function IssueTable({ issues, onEdit, onDelete, onResolve }: IssueTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[300px]">Title</TableHead>
            <TableHead>Site</TableHead>
            <TableHead>Severity</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {issues.map((issue) => (
            <TableRow key={issue.id}>
              <TableCell className="font-medium">
                <span className="line-clamp-2">{issue.title}</span>
              </TableCell>
              <TableCell>{issue.site}</TableCell>
              <TableCell>
                <Badge variant={issue.severity}>{issue.severity}</Badge>
              </TableCell>
              <TableCell>
                <Badge variant={issue.status}>
                  {issue.status.replace("_", " ")}
                </Badge>
              </TableCell>
              <TableCell>{formatDate(issue.created_at)}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  {onEdit && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(issue)}
                      aria-label={`Edit ${issue.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  )}
                  {onResolve && issue.status !== "resolved" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onResolve(issue)}
                      aria-label={`Resolve ${issue.title}`}
                      title="Mark as resolved"
                    >
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(issue)}
                      aria-label={`Delete ${issue.title}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
