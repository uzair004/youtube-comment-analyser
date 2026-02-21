"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { PasswordInput } from "./PasswordInput"

type Fields = { email: string; password: string }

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

export function LoginForm() {
  const [fields, setFields] = useState<Fields>({ email: "", password: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [formError, setFormError] = useState("")

  function handleChange(name: keyof Fields, value: string) {
    setFields((prev) => ({ ...prev, [name]: value }))
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validate(name, value) }))
    }
  }

  function handleBlur(name: keyof Fields) {
    setTouched((prev) => ({ ...prev, [name]: true }))
    setErrors((prev) => ({ ...prev, [name]: validate(name, fields[name]) }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError("")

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

      const data = await res.json()

      if (!res.ok) {
        setFormError(data.message || "Invalid email or password")
        return
      }

      toast.success("Logged in successfully")
    } catch {
      setFormError("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      <Button type="submit" className="w-full" loading={isLoading}>
        Log In
      </Button>
    </form>
  )
}
