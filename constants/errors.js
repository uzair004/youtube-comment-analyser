/**
 * Custom error classes for Crowdtone
 * Provides structured errors with codes, messages, and retry hints
 */

const ERROR_CODES = Object.freeze({
  // Scraping errors
  RATE_LIMITED: 'RATE_LIMITED',
  VIDEO_UNAVAILABLE: 'VIDEO_UNAVAILABLE',
  COMMENTS_DISABLED: 'COMMENTS_DISABLED',
  NETWORK_ERROR: 'NETWORK_ERROR',

  // LLM errors
  LLM_NOT_CONFIGURED: 'LLM_NOT_CONFIGURED',
  LLM_RATE_LIMIT: 'LLM_RATE_LIMIT',
  LLM_PARSE_ERROR: 'LLM_PARSE_ERROR',
  LLM_SAFETY_BLOCK: 'LLM_SAFETY_BLOCK',
  LLM_API_ERROR: 'LLM_API_ERROR',
  LLM_ALL_PROVIDERS_EXHAUSTED: 'LLM_ALL_PROVIDERS_EXHAUSTED',

  // Legacy aliases (for backward compat during migration)
  GEMINI_RATE_LIMIT: 'LLM_RATE_LIMIT',
  GEMINI_PARSE_ERROR: 'LLM_PARSE_ERROR',
  GEMINI_SAFETY_BLOCK: 'LLM_SAFETY_BLOCK',
  GEMINI_API_ERROR: 'LLM_API_ERROR',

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

class LLMError extends Error {
  constructor(message, code, retryable = false, details = null) {
    super(message)
    this.name = 'LLMError'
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
  LLMError,
  GeminiError: LLMError, // Backward compat alias
}
