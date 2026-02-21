"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { KeyRound, Plus } from "lucide-react"
import Card from "@/components/ui/Card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { ApiKeyTable, type ApiKeyData } from "@/components/api-keys/ApiKeyTable"
import { CreateKeyDialog } from "@/components/api-keys/CreateKeyDialog"
import { RevokeKeyDialog } from "@/components/api-keys/RevokeKeyDialog"

const API_BASE =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:3456/api"
    : "http://localhost:3456/api"

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKeyData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [newKeyName, setNewKeyName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [newKey, setNewKey] = useState<string | null>(null)
  const [keyToRevoke, setKeyToRevoke] = useState<{
    id: number
    name: string
  } | null>(null)
  const [isRevoking, setIsRevoking] = useState(false)

  useEffect(() => {
    fetchKeys()
  }, [])

  async function fetchKeys() {
    try {
      const res = await fetch(`${API_BASE}/v1/keys`, {
        credentials: "include",
      })

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          setError("not-authenticated")
        } else {
          setError("Failed to load API keys")
        }
        return
      }

      const data = await res.json()
      setKeys(data.data || data)
    } catch {
      setError("Failed to load API keys. Please check your connection.")
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreate() {
    if (!newKeyName.trim()) {
      toast.error("Please enter a name for the key")
      return
    }

    setIsCreating(true)
    try {
      const res = await fetch(`${API_BASE}/v1/keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: newKeyName.trim() }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.message || "Failed to create API key")
        return
      }

      const data = await res.json()
      const keyData = data.data || data
      setNewKey(keyData.key || keyData.apiKey || keyData.value)
      setNewKeyName("")
      fetchKeys()
    } catch {
      toast.error("Failed to create API key")
    } finally {
      setIsCreating(false)
    }
  }

  async function handleRevoke(id: number) {
    setIsRevoking(true)
    try {
      const res = await fetch(`${API_BASE}/v1/keys/${id}`, {
        method: "DELETE",
        credentials: "include",
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.message || "Failed to revoke key")
        return
      }

      toast.success("API key revoked")
      setKeys((prev) => prev.filter((k) => k.id !== id))
      setKeyToRevoke(null)
    } catch {
      toast.error("Failed to revoke key")
    } finally {
      setIsRevoking(false)
    }
  }

  if (error === "not-authenticated") {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Card className="p-8 text-center">
          <KeyRound className="size-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Not logged in
          </h2>
          <p className="text-muted-foreground mb-6">
            Please log in to manage your API keys.
          </p>
          <Link
            href="/auth"
            className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground h-9 px-4 text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            Go to Login
          </Link>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Card className="p-8 text-center">
          <p className="text-destructive">{error}</p>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">API Keys</h1>
        <p className="text-muted-foreground mt-1">
          Manage your API keys for programmatic access
        </p>
      </div>

      {/* Create Key Section */}
      <Card className="p-6 mb-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Create New Key
        </h2>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <Input
              label="Key Name"
              placeholder="e.g. Production API Key"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate()
              }}
            />
          </div>
          <Button
            onClick={handleCreate}
            loading={isCreating}
            className="shrink-0"
          >
            <Plus className="size-4" />
            Generate
          </Button>
        </div>
      </Card>

      {/* Keys Table */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Your Keys
        </h2>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-16 ml-auto" />
              </div>
            ))}
          </div>
        ) : (
          <ApiKeyTable
            keys={keys}
            onRevoke={(id) => {
              const key = keys.find((k) => k.id === id)
              if (key) setKeyToRevoke({ id: key.id, name: key.name })
            }}
          />
        )}
      </Card>

      {/* Dialogs */}
      <CreateKeyDialog newKey={newKey} onClose={() => setNewKey(null)} />
      <RevokeKeyDialog
        keyToRevoke={keyToRevoke}
        onConfirm={handleRevoke}
        onCancel={() => setKeyToRevoke(null)}
        isRevoking={isRevoking}
      />
    </div>
  )
}
