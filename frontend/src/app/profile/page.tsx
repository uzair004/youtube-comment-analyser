"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { User, Mail, Calendar } from "lucide-react"
import Card from "@/components/ui/Card"
import { Skeleton } from "@/components/ui/skeleton"
import { ProfileForm } from "@/components/auth/ProfileForm"

interface UserProfile {
  id: number
  email: string
  name: string | null
  role: string
  createdAt: string
}

const API_BASE =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:3456/api"
    : "http://localhost:3456/api"

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoadingUser, setIsLoadingUser] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch(`${API_BASE}/v1/auth/me`, {
          credentials: "include",
        })

        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            setError("not-authenticated")
          } else {
            setError("Failed to load profile")
          }
          return
        }

        const data = await res.json()
        // Handle both { data: user } and direct user response shapes
        setUser(data.data || data)
      } catch {
        setError("Failed to load profile. Please check your connection.")
      } finally {
        setIsLoadingUser(false)
      }
    }

    fetchUser()
  }, [])

  if (error === "not-authenticated") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <Card className="p-8 text-center">
          <User className="size-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Not logged in
          </h2>
          <p className="text-muted-foreground mb-6">
            Please log in to view your profile settings.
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
      <div className="max-w-2xl mx-auto px-4 py-12">
        <Card className="p-8 text-center">
          <p className="text-destructive">{error}</p>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Profile</h1>
        <p className="text-muted-foreground mt-1">
          Manage your account settings
        </p>
      </div>

      {/* User Info Section */}
      <Card className="p-6 mb-8">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Account Information
        </h2>
        {isLoadingUser ? (
          <div className="space-y-4">
            <div>
              <Skeleton className="h-3 w-16 mb-2" />
              <Skeleton className="h-5 w-48" />
            </div>
            <div>
              <Skeleton className="h-3 w-12 mb-2" />
              <Skeleton className="h-5 w-56" />
            </div>
            <div>
              <Skeleton className="h-3 w-24 mb-2" />
              <Skeleton className="h-5 w-32" />
            </div>
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <User className="size-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="text-base text-foreground">
                  {user.name || user.email.split("@")[0]}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="size-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="text-base text-foreground">{user.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="size-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-muted-foreground">Member since</p>
                <p className="text-base text-foreground">
                  {new Date(user.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </Card>

      {/* Password Change Section */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Change Password
        </h2>
        <ProfileForm />
      </Card>
    </div>
  )
}
