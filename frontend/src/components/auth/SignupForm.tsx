"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { PasswordInput } from "./PasswordInput"
import { PasswordStrengthIndicator } from "./PasswordStrengthIndicator"

type Fields = {
  name: string
  email: string
  password: string
  confirmPassword: string
}

interface SignupFormProps {
  onSuccess?: (email: string) => void
}

function validate(name: keyof Fields, value: string, fields?: Fields): string {
  if (name === "name" && !value.trim()) return "Name is required"
  if (name === "email" && !/\S+@\S+\.\S+/.test(value)) return "Invalid email address"
  if (name === "password" && value.length < 8)
    return "Password must be at least 8 characters"
  if (name === "confirmPassword") {
    if (!value) return "Please confirm your password"
    if (fields && value !== fields.password) return "Passwords do not match"
  }
  return ""
}

const API_BASE =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:3456/api"
    : "http://localhost:3456/api"

export function SignupForm({ onSuccess }: SignupFormProps) {
  const [fields, setFields] = useState<Fields>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [formError, setFormError] = useState("")

  function handleChange(name: keyof Fields, value: string) {
    const updated = { ...fields, [name]: value }
    setFields(updated)
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validate(name, value, updated) }))
    }
    // Re-validate confirmPassword when password changes
    if (name === "password" && touched.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validate("confirmPassword", updated.confirmPassword, updated),
      }))
    }
  }

  function handleBlur(name: keyof Fields) {
    setTouched((prev) => ({ ...prev, [name]: true }))
    setErrors((prev) => ({ ...prev, [name]: validate(name, fields[name], fields) }))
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
      const error = validate(name, fields[name], fields)
      allErrors[name] = error
      if (error) hasErrors = true
    }

    setTouched(allTouched)
    setErrors(allErrors)

    if (hasErrors) return

    setIsLoading(true)
    try {
      const res = await fetch(`${API_BASE}/v1/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: fields.name,
          email: fields.email,
          password: fields.password,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.message?.toLowerCase().includes("email")) {
          setErrors((prev) => ({ ...prev, email: data.message }))
        } else {
          setFormError(data.message || "Registration failed. Please try again.")
        }
        return
      }

      // Trigger parent tab switch with email pre-fill (no toast)
      onSuccess?.(fields.email)
    } catch {
      setFormError("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        label="Name"
        type="text"
        placeholder="Your name"
        value={fields.name}
        onChange={(e) => handleChange("name", e.target.value)}
        onBlur={() => handleBlur("name")}
        error={touched.name ? errors.name : undefined}
        autoComplete="name"
      />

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

      <div className="space-y-2">
        <PasswordInput
          label="Password"
          placeholder="At least 8 characters"
          value={fields.password}
          onChange={(e) => handleChange("password", e.target.value)}
          onBlur={() => handleBlur("password")}
          error={touched.password ? errors.password : undefined}
          autoComplete="new-password"
        />
        <PasswordStrengthIndicator password={fields.password} />
      </div>

      <PasswordInput
        label="Confirm Password"
        placeholder="Repeat your password"
        value={fields.confirmPassword}
        onChange={(e) => handleChange("confirmPassword", e.target.value)}
        onBlur={() => handleBlur("confirmPassword")}
        error={touched.confirmPassword ? errors.confirmPassword : undefined}
        autoComplete="new-password"
      />

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      <Button type="submit" className="w-full" loading={isLoading}>
        Create Account
      </Button>
    </form>
  )
}
