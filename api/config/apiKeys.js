/**
 * API Key Rotation Manager
 *
 * Supports multiple API keys with usage tracking and automatic rotation
 * to stay within free tier limits.
 *
 * Environment Variables:
 * - GEMINI_API_KEYS: Comma-separated list of API keys
 * - GEMINI_API_KEY: Single key fallback (deprecated)
 * - GEMINI_DAILY_LIMIT: Max requests per key per day (default: 1500)
 */

class ApiKeyManager {
  constructor(options = {}) {
    this.service = options.service || 'gemini'
    this.dailyLimit = parseInt(process.env.GEMINI_DAILY_LIMIT, 10) || 1500
    this.warningThreshold = options.warningThreshold || 0.8 // 80% of limit

    // Parse keys from environment
    this.keys = this._parseKeys()

    // Usage tracking: { keyIndex: { date: 'YYYY-MM-DD', count: number } }
    this.usage = new Map()

    // Current key index for round-robin
    this.currentIndex = 0

    // Lock to prevent race conditions
    this.rotating = false

    if (this.keys.length === 0) {
      console.warn(`[ApiKeyManager] No ${this.service} API keys configured`)
    } else {
      console.log(`[ApiKeyManager] Initialized with ${this.keys.length} ${this.service} key(s), daily limit: ${this.dailyLimit}`)
    }
  }

  /**
   * Parse API keys from environment variables
   */
  _parseKeys() {
    const keys = []

    // Try GEMINI_API_KEYS first (preferred, comma-separated)
    const multiKeys = process.env.GEMINI_API_KEYS
    if (multiKeys) {
      const parsed = multiKeys.split(',').map(k => k.trim()).filter(k => k.length > 0)
      keys.push(...parsed)
    }

    // Fallback to single GEMINI_API_KEY
    const singleKey = process.env.GEMINI_API_KEY
    if (singleKey && !keys.includes(singleKey)) {
      keys.push(singleKey)
    }

    return keys
  }

  /**
   * Get today's date string for usage tracking
   */
  _getToday() {
    return new Date().toISOString().split('T')[0]
  }

  /**
   * Get usage count for a key index
   */
  _getUsage(keyIndex) {
    const today = this._getToday()
    const usageData = this.usage.get(keyIndex)

    if (!usageData || usageData.date !== today) {
      // Reset for new day
      this.usage.set(keyIndex, { date: today, count: 0 })
      return 0
    }

    return usageData.count
  }

  /**
   * Increment usage count for a key index
   */
  _incrementUsage(keyIndex) {
    const today = this._getToday()
    const current = this._getUsage(keyIndex)
    this.usage.set(keyIndex, { date: today, count: current + 1 })
  }

  /**
   * Check if a key has available quota
   */
  _hasQuota(keyIndex) {
    return this._getUsage(keyIndex) < this.dailyLimit
  }

  /**
   * Find next available key with quota
   */
  _findAvailableKey() {
    const startIndex = this.currentIndex
    let attempts = 0

    while (attempts < this.keys.length) {
      const index = (startIndex + attempts) % this.keys.length
      if (this._hasQuota(index)) {
        return index
      }
      attempts++
    }

    return -1 // All keys exhausted
  }

  /**
   * Check if we have any API keys configured
   */
  hasKeys() {
    return this.keys.length > 0
  }

  /**
   * Get the current API key (with rotation if needed)
   *
   * @returns {{ key: string, index: number, remaining: number } | null}
   */
  getKey() {
    if (this.keys.length === 0) {
      return null
    }

    // Check if current key has quota
    if (!this._hasQuota(this.currentIndex)) {
      // Try to find another key
      const availableIndex = this._findAvailableKey()

      if (availableIndex === -1) {
        console.error('[ApiKeyManager] All API keys have reached daily limit!')
        return null
      }

      console.log(`[ApiKeyManager] Rotating from key ${this.currentIndex + 1} to key ${availableIndex + 1}`)
      this.currentIndex = availableIndex
    }

    const usage = this._getUsage(this.currentIndex)
    const remaining = this.dailyLimit - usage

    // Warn if approaching limit
    if (usage >= this.dailyLimit * this.warningThreshold) {
      console.warn(`[ApiKeyManager] Key ${this.currentIndex + 1} at ${Math.round(usage / this.dailyLimit * 100)}% of daily limit (${remaining} remaining)`)
    }

    return {
      key: this.keys[this.currentIndex],
      index: this.currentIndex,
      remaining,
    }
  }

  /**
   * Record a successful API call
   */
  recordUsage() {
    this._incrementUsage(this.currentIndex)

    // Round-robin: move to next key for next request
    if (this.keys.length > 1) {
      this.currentIndex = (this.currentIndex + 1) % this.keys.length
    }
  }

  /**
   * Get usage statistics for all keys
   */
  getStats() {
    const stats = {
      totalKeys: this.keys.length,
      dailyLimit: this.dailyLimit,
      keys: [],
      totalUsed: 0,
      totalRemaining: 0,
    }

    for (let i = 0; i < this.keys.length; i++) {
      const used = this._getUsage(i)
      const remaining = this.dailyLimit - used
      stats.keys.push({
        index: i + 1,
        used,
        remaining,
        percentUsed: Math.round(used / this.dailyLimit * 100),
      })
      stats.totalUsed += used
      stats.totalRemaining += remaining
    }

    return stats
  }

  /**
   * Check if we have available capacity
   */
  hasCapacity() {
    return this._findAvailableKey() !== -1
  }

  /**
   * Get remaining capacity across all keys
   */
  getRemainingCapacity() {
    let total = 0
    for (let i = 0; i < this.keys.length; i++) {
      total += this.dailyLimit - this._getUsage(i)
    }
    return total
  }
}

// Singleton instances for different services
const geminiKeyManager = new ApiKeyManager({ service: 'gemini' })

module.exports = {
  ApiKeyManager,
  geminiKeyManager,
}
