"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PasswordInput } from "./PasswordInput"

type Fields = {
  currentPassword: string
  newPassword: string
  confirmNewPassword: string
}

const INITIAL_FIELDS: Fields = {
  currentPassword: "",
  newPassword: "",
  confirmNewPassword: "",
}

function validate(name: keyof Fields, value: string, fields?: Fields): string {
  if (name === "currentPassword" && !value) return "Current password is required"
  if (name === "newPassword" && value.length < 8)
    return "New password must be at least 8 characters"
  if (name === "confirmNewPassword") {
    if (!value) return "Please confirm your new password"
    if (fields && value !== fields.newPassword) return "Passwords do not match"
  }
  return ""
}

const API_BASE =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:3456/api"
    : "http://localhost:3456/api"

export function ProfileForm() {
  const [fields, setFields] = useState<Fields>(INITIAL_FIELDS)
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
    // Re-validate confirmNewPassword when newPassword changes
    if (name === "newPassword" && touched.confirmNewPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmNewPassword: validate(
          "confirmNewPassword",
          updated.confirmNewPassword,
          updated
        ),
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
      const res = await fetch(`${API_BASE}/v1/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          currentPassword: fields.currentPassword,
          newPassword: fields.newPassword,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.message?.toLowerCase().includes("current")) {
          setErrors((prev) => ({ ...prev, currentPassword: data.message }))
        } else {
          setFormError(data.message || "Failed to update password")
        }
        return
      }

      toast.success("Password updated successfully")
      setFields(INITIAL_FIELDS)
      setErrors({})
      setTouched({})
    } catch {
      setFormError("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <PasswordInput
        label="Current Password"
        placeholder="Enter your current password"
        value={fields.currentPassword}
        onChange={(e) => handleChange("currentPassword", e.target.value)}
        onBlur={() => handleBlur("currentPassword")}
        error={touched.currentPassword ? errors.currentPassword : undefined}
        autoComplete="current-password"
      />

      <PasswordInput
        label="New Password"
        placeholder="At least 8 characters"
        value={fields.newPassword}
        onChange={(e) => handleChange("newPassword", e.target.value)}
        onBlur={() => handleBlur("newPassword")}
        error={touched.newPassword ? errors.newPassword : undefined}
        autoComplete="new-password"
      />

      <PasswordInput
        label="Confirm New Password"
        placeholder="Repeat your new password"
        value={fields.confirmNewPassword}
        onChange={(e) => handleChange("confirmNewPassword", e.target.value)}
        onBlur={() => handleBlur("confirmNewPassword")}
        error={touched.confirmNewPassword ? errors.confirmNewPassword : undefined}
        autoComplete="new-password"
      />

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      <Button type="submit" className="w-full" loading={isLoading}>
        Update Password
      </Button>
    </form>
  )
}
