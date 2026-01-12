import type { Issue, IssueFormData } from "@/types"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { IssueForm } from "./IssueForm"

interface EditIssueDialogProps {
  issue: Issue | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: IssueFormData) => Promise<void>
  isSubmitting?: boolean
}

export function EditIssueDialog({
  issue,
  open,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
}: EditIssueDialogProps) {
  if (!issue) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>Edit Issue</DialogTitle>
          <DialogDescription>
            Update the issue details below.
          </DialogDescription>
        </DialogHeader>
        <IssueForm
          issue={issue}
          onSubmit={onSubmit}
          onCancel={() => onOpenChange(false)}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  )
}
