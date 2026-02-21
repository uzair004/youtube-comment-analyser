"use client"

import { useState } from "react"
import { Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { extractVideoId } from "@/lib/api"

export function TopBar() {
  const router = useRouter()
  const [url, setUrl] = useState("")
  const [hasError, setHasError] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = url.trim()
    if (!trimmed) return

    const videoId = extractVideoId(trimmed)
    if (videoId) {
      setHasError(false)
      setUrl("")
      router.push(`/video/${videoId}`)
    } else {
      setHasError(true)
    }
  }

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="h-4" />
      <form onSubmit={handleSubmit} className="flex-1 max-w-xl">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              if (hasError) setHasError(false)
            }}
            placeholder="Paste YouTube URL to analyze..."
            className={`w-full bg-muted rounded-lg border-none pl-9 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 transition-shadow ${
              hasError ? "ring-2 ring-destructive/50" : ""
            }`}
          />
        </div>
      </form>
    </header>
  )
}
