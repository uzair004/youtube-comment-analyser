/**
 * In-Memory Sliding Window Rate Limit Store
 *
 * Provides per-API-key rate limiting and burst detection using
 * sliding window algorithm with Map-based timestamp buckets.
 *
 * No external dependencies (no Redis). State resets on server restart.
 */

// Separate Maps for rate limiting and burst detection
const rateLimitBuckets = new Map()
const burstBuckets = new Map()

/**
 * Check if a request is within the rate limit for a given API key.
 * Uses sliding window: tracks individual request timestamps and counts
 * those within the window.
 *
 * @param {string|number} apiKeyId - The API key identifier
 * @param {number} limit - Maximum requests allowed in the window
 * @param {number} windowMs - Window size in milliseconds (default: 60000 = 1 minute)
 * @returns {{ allowed: boolean, count: number, retryAfter: number }}
 */
function checkRateLimit(apiKeyId, limit, windowMs = 60000) {
  const now = Date.now()
  const key = String(apiKeyId)

  if (!rateLimitBuckets.has(key)) {
    rateLimitBuckets.set(key, [])
  }

  const timestamps = rateLimitBuckets.get(key)
  const cutoff = now - windowMs

  // Filter in-place: remove timestamps older than the window
  let writeIdx = 0
  for (let i = 0; i < timestamps.length; i++) {
    if (timestamps[i] > cutoff) {
      timestamps[writeIdx++] = timestamps[i]
    }
  }
  timestamps.length = writeIdx

  if (timestamps.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil((timestamps[0] + windowMs - now) / 1000))
    return { allowed: false, count: timestamps.length, retryAfter }
  }

  timestamps.push(now)
  return { allowed: true, count: timestamps.length, retryAfter: 0 }
}

/**
 * Track and count requests in a short burst window for a given API key.
 *
 * @param {string|number} apiKeyId - The API key identifier
 * @param {number} windowMs - Burst window in milliseconds (default: 1000 = 1 second)
 * @returns {number} Number of requests in the current burst window
 */
function checkBurst(apiKeyId, windowMs = 1000) {
  const now = Date.now()
  const key = String(apiKeyId)

  if (!burstBuckets.has(key)) {
    burstBuckets.set(key, [])
  }

  const timestamps = burstBuckets.get(key)
  const cutoff = now - windowMs

  // Filter in-place: remove timestamps older than the window
  let writeIdx = 0
  for (let i = 0; i < timestamps.length; i++) {
    if (timestamps[i] > cutoff) {
      timestamps[writeIdx++] = timestamps[i]
    }
  }
  timestamps.length = writeIdx

  timestamps.push(now)
  return timestamps.length
}

/**
 * Clean up expired entries from both Maps.
 * Called periodically to prevent unbounded memory growth.
 *
 * @returns {{ rateLimitKeys: number, burstKeys: number }}
 */
function cleanup() {
  const now = Date.now()

  // Clean rate limit buckets (entries older than 60s)
  for (const [key, timestamps] of rateLimitBuckets) {
    const cutoff = now - 60000
    let writeIdx = 0
    for (let i = 0; i < timestamps.length; i++) {
      if (timestamps[i] > cutoff) {
        timestamps[writeIdx++] = timestamps[i]
      }
    }
    timestamps.length = writeIdx

    if (timestamps.length === 0) {
      rateLimitBuckets.delete(key)
    }
  }

  // Clean burst buckets (entries older than 2s)
  for (const [key, timestamps] of burstBuckets) {
    const cutoff = now - 2000
    let writeIdx = 0
    for (let i = 0; i < timestamps.length; i++) {
      if (timestamps[i] > cutoff) {
        timestamps[writeIdx++] = timestamps[i]
      }
    }
    timestamps.length = writeIdx

    if (timestamps.length === 0) {
      burstBuckets.delete(key)
    }
  }

  return { rateLimitKeys: rateLimitBuckets.size, burstKeys: burstBuckets.size }
}

// Periodic cleanup every 60 seconds
const cleanupTimer = setInterval(cleanup, 60 * 1000)
cleanupTimer.unref() // Don't prevent Node.js process exit

/**
 * Stop the periodic cleanup timer.
 * Useful for tests and graceful shutdown.
 */
function stopCleanup() {
  clearInterval(cleanupTimer)
}

module.exports = { checkRateLimit, checkBurst, cleanup, stopCleanup }
