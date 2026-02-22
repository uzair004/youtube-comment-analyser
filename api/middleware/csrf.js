/**
 * CSRF Protection Middleware
 *
 * Uses csrf-csrf (Double Submit Cookie pattern) to protect cookie-authenticated
 * mutation endpoints from cross-site request forgery attacks.
 *
 * - API key requests bypass CSRF (browsers don't auto-send X-API-Key headers)
 * - Requests without cookie authentication bypass CSRF (no CSRF risk)
 * - Only cookie-authenticated mutation requests (POST, PUT, DELETE) require CSRF tokens
 */

const { doubleCsrf } = require('csrf-csrf')

const { doubleCsrfProtection, generateCsrfToken } = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET,
  getSessionIdentifier: (req) => {
    // Use the access token cookie as session identifier
    return req.cookies?.accessToken || ''
  },
  cookieName: '__Host-csrf-token',
  cookieOptions: {
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    path: '/',
  },
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
})

/**
 * CSRF protection middleware that skips API key requests and non-cookie requests
 */
function csrfProtection(req, res, next) {
  // API key requests are not vulnerable to CSRF (browsers don't auto-send X-API-Key)
  if (req.headers['x-api-key']) {
    return next()
  }
  // Only apply CSRF to cookie-authenticated requests
  if (!req.cookies?.accessToken) {
    return next()
  }
  return doubleCsrfProtection(req, res, next)
}

module.exports = { csrfProtection, generateCsrfToken }
