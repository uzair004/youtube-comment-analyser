/**
 * Email Validation Helpers
 *
 * Checks for disposable/throwaway email domains at signup.
 */

const { isDisposableEmail } = require('disposable-email-domains-js')

/**
 * Check if an email address uses a disposable/throwaway domain
 * @param {string} email - Email address to check
 * @returns {boolean} true if the email domain is disposable
 */
function isDisposableEmailAddress(email) {
  if (!email || typeof email !== 'string') return false
  return isDisposableEmail(email.toLowerCase())
}

module.exports = { isDisposableEmailAddress }
