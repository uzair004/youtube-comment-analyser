function getStrength(password: string): {
  level: number
  label: string
  color: string
} {
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^a-zA-Z0-9]/.test(password)) score++

  if (score <= 1) return { level: 1, label: "Weak", color: "bg-red-500" }
  if (score === 2) return { level: 2, label: "Fair", color: "bg-amber-500" }
  if (score === 3) return { level: 3, label: "Good", color: "bg-blue-500" }
  return { level: 4, label: "Strong", color: "bg-green-500" }
}

export function PasswordStrengthIndicator({
  password,
}: {
  password: string
}) {
  if (!password) return null

  const { level, label, color } = getStrength(password)

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1 flex-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              i <= level ? color : "bg-muted"
            }`}
          />
        ))}
      </div>
      <span
        className={`text-xs font-medium ${
          level === 1
            ? "text-red-500"
            : level === 2
              ? "text-amber-500"
              : level === 3
                ? "text-blue-500"
                : "text-green-500"
        }`}
      >
        {label}
      </span>
    </div>
  )
}
