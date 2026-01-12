import type { IssueFormData } from "@/types"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { IssueForm } from "./IssueForm"

interface CreateIssueDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: IssueFormData) => Promise<void>
  isSubmitting?: boolean
}

export function CreateIssueDialog({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
}: CreateIssueDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>Create New Issue</DialogTitle>
          <DialogDescription>
            Fill in the details below to create a new clinical trial issue.
          </DialogDescription>
        </DialogHeader>
        <IssueForm
          onSubmit={onSubmit}
          onCancel={() => onOpenChange(false)}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  )
}
