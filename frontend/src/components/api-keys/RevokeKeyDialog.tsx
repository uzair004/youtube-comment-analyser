"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface RevokeKeyDialogProps {
  keyToRevoke: { id: number; name: string } | null
  onConfirm: (id: number) => void
  onCancel: () => void
  isRevoking: boolean
}

export function RevokeKeyDialog({
  keyToRevoke,
  onConfirm,
  onCancel,
  isRevoking,
}: RevokeKeyDialogProps) {
  return (
    <AlertDialog open={!!keyToRevoke} onOpenChange={() => onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke API Key</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to revoke the key &ldquo;
            {keyToRevoke?.name || "Unnamed Key"}&rdquo;? This action cannot be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isRevoking}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isRevoking}
            onClick={() => keyToRevoke && onConfirm(keyToRevoke.id)}
          >
            {isRevoking ? "Revoking..." : "Revoke"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
