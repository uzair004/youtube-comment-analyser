/**
 * Authenticated fetch wrapper with silent token refresh
 *
 * Provides authFetch() which transparently refreshes expired access tokens
 * using a singleton promise pattern to prevent concurrent refresh calls.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api'

// Singleton refresh promise -- ensures only one refresh call at a time
let refreshPromise: Promise<boolean> | null = null

/**
 * Attempt to refresh the access token using the httpOnly refresh cookie.
 * Uses singleton pattern: concurrent calls share one promise.
 * @returns true if refresh succeeded, false otherwise
 */
export async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/v1/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      return res.ok
    } catch {
      return false
    }
  })()

  try {
    return await refreshPromise
  } finally {
    refreshPromise = null
  }
}

/**
 * Authenticated fetch wrapper.
 * Automatically includes credentials and retries once on 401
 * after performing a silent token refresh.
 */
export async function authFetch(
  url: string,
  options?: RequestInit
): Promise<Response> {
  const mergedOptions: RequestInit = {
    ...options,
    credentials: 'include',
  }

  const response = await fetch(url, mergedOptions)

  if (response.status === 401) {
    const refreshed = await refreshAccessToken()

    if (refreshed) {
      // Retry the original request once
      return fetch(url, mergedOptions)
    }
  }

  return response
}
