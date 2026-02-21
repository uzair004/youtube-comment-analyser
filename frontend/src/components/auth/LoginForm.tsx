"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { PasswordInput } from "./PasswordInput"
import { SuccessBanner } from "./SuccessBanner"

type Fields = { email: string; password: string }

interface LoginFormProps {
  returnTo?: string
  initialEmail?: string
  showSuccessBanner?: boolean
}

function validate(name: keyof Fields, value: string): string {
  if (name === "email" && !/\S+@\S+\.\S+/.test(value)) return "Invalid email address"
  if (name === "password" && value.length < 8)
    return "Password must be at least 8 characters"
  return ""
}

const API_BASE =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:3456/api"
    : "http://localhost:3456/api"

export function LoginForm({
  returnTo = "/",
  initialEmail = "",
  showSuccessBanner = false,
}: LoginFormProps) {
  const router = useRouter()
  const [fields, setFields] = useState<Fields>({
    email: initialEmail,
    password: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [formError, setFormError] = useState("")
  const [rateLimitCountdown, setRateLimitCountdown] = useState(0)
  const [emailNotVerified, setEmailNotVerified] = useState(false)

  // Update email field when initialEmail prop changes (signup -> login flow)
  useEffect(() => {
    if (initialEmail) {
      setFields((prev) => ({ ...prev, email: initialEmail }))
    }
  }, [initialEmail])

  // Countdown timer for rate limit cooldown
  useEffect(() => {
    if (rateLimitCountdown <= 0) return

    const interval = setInterval(() => {
      setRateLimitCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [rateLimitCountdown])

  function handleChange(name: keyof Fields, value: string) {
    setFields((prev) => ({ ...prev, [name]: value }))
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validate(name, value) }))
    }
    // Reset error states when user changes input
    setEmailNotVerified(false)
    setRateLimitCountdown(0)
    setFormError("")
  }

  function handleBlur(name: keyof Fields) {
    setTouched((prev) => ({ ...prev, [name]: true }))
    setErrors((prev) => ({ ...prev, [name]: validate(name, fields[name]) }))
  }

  async function handleResendVerification() {
    try {
      await fetch(`${API_BASE}/v1/auth/resend-verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: fields.email }),
      })
      setFormError("Verification email sent. Check your inbox.")
      setEmailNotVerified(false)
    } catch {
      setFormError("Failed to resend verification email. Please try again.")
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError("")
    setEmailNotVerified(false)

    // Mark all fields as touched and validate
    const allTouched: Record<string, boolean> = {}
    const allErrors: Record<string, string> = {}
    let hasErrors = false

    for (const name of Object.keys(fields) as (keyof Fields)[]) {
      allTouched[name] = true
      const error = validate(name, fields[name])
      allErrors[name] = error
      if (error) hasErrors = true
    }

    setTouched(allTouched)
    setErrors(allErrors)

    if (hasErrors) return

    setIsLoading(true)
    try {
      const res = await fetch(`${API_BASE}/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: fields.email, password: fields.password }),
      })

      if (!res.ok) {
        // Rate limiting
        if (res.status === 429) {
          const retryAfter = parseInt(res.headers.get("Retry-After") || "30", 10)
          setRateLimitCountdown(retryAfter)
          return
        }

        const data = await res.json()

        // Email not verified
        if (data.code === "EMAIL_NOT_VERIFIED") {
          setEmailNotVerified(true)
          setFormError(data.message || "Please verify your email before logging in.")
          return
        }

        // All other errors -- always vague for security
        setFormError("Invalid email or password")
        return
      }

      // Instant redirect on success (no toast)
      router.replace(returnTo)
    } catch {
      setFormError("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {showSuccessBanner && (
        <SuccessBanner message="Account created! Check your email to verify, then log in." />
      )}

      <Input
        label="Email"
        type="email"
        placeholder="you@example.com"
        value={fields.email}
        onChange={(e) => handleChange("email", e.target.value)}
        onBlur={() => handleBlur("email")}
        error={touched.email ? errors.email : undefined}
        autoComplete="email"
      />

      <PasswordInput
        label="Password"
        placeholder="Enter your password"
        value={fields.password}
        onChange={(e) => handleChange("password", e.target.value)}
        onBlur={() => handleBlur("password")}
        error={touched.password ? errors.password : undefined}
        autoComplete="current-password"
      />

      {formError && !emailNotVerified && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      {emailNotVerified && (
        <div role="alert" className="text-sm text-destructive space-y-1">
          <p>{formError}</p>
          <button
            type="button"
            onClick={handleResendVerification}
            className="text-sm text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
          >
            Resend verification email
          </button>
        </div>
      )}

      {rateLimitCountdown > 0 && (
        <p role="alert" className="text-sm text-amber-500 font-medium">
          Too many attempts. Try again in {rateLimitCountdown} second
          {rateLimitCountdown !== 1 ? "s" : ""}.
        </p>
      )}

      <Button
        type="submit"
        className="w-full"
        loading={isLoading}
        disabled={rateLimitCountdown > 0}
      >
        Log In
      </Button>
    </form>
  )
}
