/**
 * Custom error classes for YouTube Comment Analyser
 * Provides structured errors with codes, messages, and retry hints
 */

const ERROR_CODES = Object.freeze({
  // Scraping errors
  RATE_LIMITED: 'RATE_LIMITED',
  VIDEO_UNAVAILABLE: 'VIDEO_UNAVAILABLE',
  COMMENTS_DISABLED: 'COMMENTS_DISABLED',
  NETWORK_ERROR: 'NETWORK_ERROR',

  // Gemini errors
  GEMINI_RATE_LIMIT: 'GEMINI_RATE_LIMIT',
  GEMINI_PARSE_ERROR: 'GEMINI_PARSE_ERROR',
  GEMINI_SAFETY_BLOCK: 'GEMINI_SAFETY_BLOCK',
  GEMINI_API_ERROR: 'GEMINI_API_ERROR',

  // General
  INVALID_URL: 'INVALID_URL',
  NO_COMMENTS: 'NO_COMMENTS',
})

class ScrapingError extends Error {
  constructor(message, code, retryable = false, details = null) {
    super(message)
    this.name = 'ScrapingError'
    this.code = code
    this.retryable = retryable
    this.details = details
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      retryable: this.retryable,
    }
  }
}

class GeminiError extends Error {
  constructor(message, code, retryable = false, details = null) {
    super(message)
    this.name = 'GeminiError'
    this.code = code
    this.retryable = retryable
    this.details = details
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      retryable: this.retryable,
    }
  }
}

module.exports = {
  ERROR_CODES,
  ScrapingError,
  GeminiError,
}
