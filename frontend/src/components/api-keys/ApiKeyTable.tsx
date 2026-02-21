"use client"

import { Copy, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

export interface ApiKeyData {
  id: number
  name: string
  keyPrefix: string
  permissions: string[]
  isActive: boolean
  createdAt: string
  lastUsedAt: string | null
}

interface ApiKeyTableProps {
  keys: ApiKeyData[]
  onRevoke: (id: number) => void
}

export function ApiKeyTable({ keys, onRevoke }: ApiKeyTableProps) {
  function copyPrefix(prefix: string) {
    navigator.clipboard.writeText(prefix).then(() => {
      toast.success("Key prefix copied to clipboard")
    })
  }

  if (keys.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-base">No API keys yet</p>
        <p className="text-sm mt-1">
          Create a key above to get started with programmatic access.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto -mx-6 px-6">
      <table className="w-full min-w-[500px]">
        <thead>
          <tr className="border-b border-border">
            <th className="py-3 px-4 text-left text-sm font-medium text-muted-foreground">
              Name
            </th>
            <th className="py-3 px-4 text-left text-sm font-medium text-muted-foreground">
              Key
            </th>
            <th className="py-3 px-4 text-left text-sm font-medium text-muted-foreground">
              Created
            </th>
            <th className="py-3 px-4 text-right text-sm font-medium text-muted-foreground">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {keys.map((apiKey) => (
            <tr key={apiKey.id} className="border-b border-border">
              <td className="py-3 px-4 text-sm font-medium text-foreground">
                {apiKey.name || "Unnamed Key"}
              </td>
              <td className="py-3 px-4 text-sm font-mono text-muted-foreground">
                {apiKey.keyPrefix}...
              </td>
              <td className="py-3 px-4 text-sm text-muted-foreground">
                {new Date(apiKey.createdAt).toLocaleDateString()}
              </td>
              <td className="py-3 px-4">
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="min-h-[44px] min-w-[44px]"
                    onClick={() => copyPrefix(apiKey.keyPrefix)}
                    aria-label="Copy key prefix"
                  >
                    <Copy className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="min-h-[44px] min-w-[44px] text-destructive hover:text-destructive"
                    onClick={() => onRevoke(apiKey.id)}
                    aria-label="Revoke key"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
