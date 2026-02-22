/**
 * XSS Sanitization Utility
 *
 * Strips all HTML tags from user-generated content before database storage.
 * Uses sanitize-html with an empty allow list to produce plain text output.
 */

const sanitizeHtml = require('sanitize-html')

const STRIP_ALL = { allowedTags: [], allowedAttributes: {} }

/**
 * Strip all HTML from a string input.
 * Returns the input unchanged if it is not a string.
 * @param {*} input - Value to sanitize
 * @returns {*} Plain text string (or original value if not a string)
 */
function sanitizeText(input) {
  if (typeof input !== 'string') return input
  return sanitizeHtml(input, STRIP_ALL).trim()
}

/**
 * Sanitize specific string fields on an object.
 * Returns a shallow copy with the specified fields stripped of HTML.
 * @param {Object} obj - Object containing fields to sanitize
 * @param {string[]} fields - Field names to sanitize
 * @returns {Object} Shallow copy with sanitized fields
 */
function sanitizeObject(obj, fields) {
  const result = { ...obj }
  for (const field of fields) {
    if (typeof result[field] === 'string') {
      result[field] = sanitizeText(result[field])
    }
  }
  return result
}

module.exports = { sanitizeText, sanitizeObject }
