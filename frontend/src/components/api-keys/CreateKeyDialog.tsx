"use client"

import { Copy } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface CreateKeyDialogProps {
  newKey: string | null
  onClose: () => void
}

export function CreateKeyDialog({ newKey, onClose }: CreateKeyDialogProps) {
  function copyKey() {
    if (!newKey) return
    navigator.clipboard.writeText(newKey).then(() => {
      toast.success("Key copied to clipboard")
    })
  }

  return (
    <Dialog open={!!newKey} onOpenChange={() => {}}>
      <DialogContent
        showCloseButton={false}
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>API Key Created</DialogTitle>
          <DialogDescription>
            Copy this key now. It will not be shown again.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <div className="flex-1 rounded-lg bg-muted p-3 font-mono text-sm break-all text-foreground">
            {newKey}
          </div>
          <Button
            variant="outline"
            size="icon"
            className="shrink-0 min-h-[44px] min-w-[44px]"
            onClick={copyKey}
            aria-label="Copy key"
          >
            <Copy className="size-4" />
          </Button>
        </div>

        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
