'use client'

/**
 * Auth context and hook for managing frontend authentication state.
 *
 * Provides AuthProvider (wraps app tree) and useAuth hook (consumes auth state).
 * On mount, checks /auth/me to determine if user is logged in.
 * Exposes login, logout, and checkAuth methods for auth state management.
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api'

// ============ Types ============

export interface User {
  id: number
  email: string
  name?: string
  role: string
  plan: string
}

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (user: User) => void
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
}

// ============ Context ============

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

// ============ Provider ============

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/v1/auth/me`, {
        credentials: 'include',
      })

      if (res.ok) {
        const json = await res.json()
        // Backend wraps in { success: true, data: { user } }
        const userData = json.data?.user ?? json.user ?? null
        setUser(userData)
      } else {
        setUser(null)
      }
    } catch {
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const login = useCallback((userData: User) => {
    setUser(userData)
  }, [])

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_BASE}/v1/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      })
    } catch {
      // Proceed with local cleanup even if request fails
    }
    setUser(null)
    router.push('/')
  }, [router])

  const value: AuthContextValue = {
    user,
    isAuthenticated: user !== null,
    isLoading,
    login,
    logout,
    checkAuth,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// ============ Hook ============

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
