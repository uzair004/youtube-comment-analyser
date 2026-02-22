# Phase 12: OWASP Hardening & Token Security - Research

**Researched:** 2026-02-22
**Domain:** Input validation, XSS prevention, CSRF protection, JWT token security
**Confidence:** HIGH

## Summary

This phase adds five security hardening capabilities to the Express.js API: Zod input validation on all endpoints, XSS sanitization on user-generated content, CSRF protection for cookie-authenticated mutations, separate JWT secrets per token type, and refresh token replay detection with session revocation.

The codebase already has a well-structured validation middleware (`api/middleware/validate.js`) that imports Zod and provides `validate()`, `validateBody()`, `validateQuery()`, and `validateParams()` helpers. However, **Zod is NOT declared in package.json** -- it is imported but not installed as a dependency. Six route files already use Zod schemas via this middleware (auth, keys, credits, admin, usage, payments). Six route files do NOT use Zod yet and rely on manual validation (analyze, videos, leaderboard, blog, newsletter, transcriptInsights). The JWT system currently uses a single `JWT_SECRET` for all three token types (access, refresh, email verification). Refresh tokens are stateless JWTs with no database storage, meaning replay detection is not possible today.

**Primary recommendation:** Install Zod as a declared dependency, add Zod schemas to the six unvalidated route files, create a sanitization utility using sanitize-html that strips all HTML, implement csrf-csrf for cookie-authenticated mutations, split JWT_SECRET into three separate secrets, and add a RefreshToken Prisma model for database-backed rotation with replay detection.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Input validation**: Lenient mode -- strip unknown fields silently (no error for extra fields, just discard them). Single error message per validation failure (not field-level error arrays). Validate both request bodies AND query parameters. Coerce types when safe (string "60" to number 60, "true" to boolean true).
- **XSS & content safety**: Sanitize on write (store clean). Strip all HTML entirely -- plain text only, no safe subset. Full security response headers via helmet or similar. Audit codebase to find all user-content fields that need sanitization.
- **CSRF strategy**: Not discussed -- Claude's discretion on whether/how to implement based on cookie auth patterns and RapidAPI/Apify deployment context.
- **Token separation**: Separate environment variables: JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, JWT_EMAIL_SECRET -- each independently configured. App must fail to start if any of the three JWT secrets are missing. Refresh token replay detection: revoke ALL sessions for the user (assume compromise, force re-login everywhere). DB-stored refresh tokens for revocation tracking.
- **Deployment context**: APIs will be published on RapidAPI / Apify or similar platforms. Those platforms handle payments, API key management, and some usage tracking. Simplify where the platform already provides capabilities.

### Claude's Discretion
- CSRF strategy: Whether and how to implement based on the cookie auth patterns and deployment context.

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| OWASP-01 | All API endpoints have Zod validation schemas with the zod dependency properly declared | Install zod as explicit dependency. Add schemas to 6 unvalidated route files (analyze, videos, leaderboard, blog, newsletter, transcriptInsights). Modify validate middleware for lenient mode (strip unknowns, single error message, type coercion). |
| OWASP-02 | User-generated content is sanitized against XSS via sanitize-html | Install sanitize-html. Create sanitization utility with `allowedTags: [], allowedAttributes: {}`. Apply to all user-content fields identified in codebase audit. |
| OWASP-03 | Cookie-authenticated requests are protected by CSRF tokens (csrf-csrf Double Submit Cookie) | Install csrf-csrf. Configure with `getSecret()` using dedicated CSRF secret, `getSessionIdentifier()` using JWT payload or cookie value. Add `/api/v1/auth/csrf-token` endpoint. Apply doubleCsrfProtection to cookie-authenticated mutation routes. |
| AUTH-04 | Access, refresh, and email verification tokens use separate JWT secrets | Replace single JWT_SECRET with JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, JWT_EMAIL_SECRET. Update validateEnv to require all three. Update generateAccessToken, generateRefreshToken, generateVerificationToken to use respective secrets. Update verifyToken to accept secret parameter. |
| AUTH-05 | Refresh tokens are rotated on each use and old tokens are revoked | Add RefreshToken Prisma model (token hash, userId, family, isRevoked, expiresAt). Store refresh tokens in DB on generation. On refresh: verify token exists in DB and is not revoked, issue new pair, revoke old token. On replay detection (token already revoked): revoke ALL tokens for user. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| zod | ^3.25 | Request validation schemas | Already used in codebase (6 routes), TypeScript-first schema validation with coercion support, strip mode is default behavior |
| sanitize-html | ^2.17 | XSS prevention via HTML stripping | Most popular Node.js HTML sanitizer, configurable allow-lists, well-maintained |
| csrf-csrf | ^4.0 | CSRF protection via Double Submit Cookie | Successor to deprecated csurf, stateless pattern works without sessions, designed for SPAs |
| jsonwebtoken | ^9.0 (existing) | JWT token generation/verification | Already installed, supports per-call secret parameter |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| helmet | ^8.1 (existing) | Security response headers | Already installed and configured in server.js |
| cookie-parser | ^1.4 (existing) | Cookie parsing | Already installed, required by csrf-csrf |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| sanitize-html | DOMPurify (isomorphic-dompurify) | DOMPurify is OWASP-recommended but designed for browser DOM; sanitize-html is purpose-built for Node.js server-side and does not need jsdom |
| sanitize-html | xss (npm) | Lighter weight but less configurable; sanitize-html's `allowedTags: []` is cleaner for "strip all" |
| csrf-csrf | csrf-sync | csrf-sync uses Synchroniser Token Pattern requiring sessions; csrf-csrf uses stateless Double Submit Cookie which fits the JWT/cookie hybrid auth |

**Installation:**
```bash
npm install zod sanitize-html csrf-csrf
```

## Architecture Patterns

### Recommended Project Structure
```
api/
├── middleware/
│   ├── validate.js          # MODIFY: lenient mode, single error, coercion
│   ├── sanitize.js          # NEW: XSS sanitization middleware
│   ├── csrf.js              # NEW: CSRF protection middleware
│   └── auth.js              # MODIFY: separate secrets, token type verification
├── routes/
│   ├── analyze.js           # MODIFY: add Zod schema
│   ├── videos.js            # MODIFY: add Zod schema
│   ├── leaderboard.js       # MODIFY: add Zod schema
│   ├── blog.js              # MODIFY: add Zod schema
│   ├── newsletter.js        # MODIFY: add Zod schema
│   └── transcriptInsights.js # MODIFY: add Zod schema
├── config/
│   └── validateEnv.js       # MODIFY: require 3 JWT secrets
├── lib/
│   └── sanitize.js          # NEW: sanitization utility functions
├── server.js                # MODIFY: register CSRF middleware
services/
└── auth/
    ├── authService.js        # MODIFY: DB-stored refresh tokens, replay detection
    └── emailService.js       # MODIFY: use JWT_EMAIL_SECRET
prisma/
└── schema.prisma             # MODIFY: add RefreshToken model
```

### Pattern 1: Lenient Validation with Single Error Message
**What:** Zod schemas use default strip mode (discards unknown fields) and coercion. Validation errors return a single generic message, not field-level details.
**When to use:** All API endpoint validation.
**Example:**
```javascript
// In api/middleware/validate.js -- modified error handling
function validate(schema) {
  return (req, res, next) => {
    try {
      const toValidate = {}
      if (schema.shape?.body) toValidate.body = req.body
      if (schema.shape?.query) toValidate.query = req.query
      if (schema.shape?.params) toValidate.params = req.params

      const result = schema.parse(toValidate)

      if (result.body) req.body = result.body
      if (result.query) req.query = result.query
      if (result.params) req.params = result.params

      next()
    } catch (err) {
      if (err instanceof z.ZodError) {
        // Single error message per user decision (not field-level arrays)
        return response.badRequest(res, 'Invalid request body')
      }
      next(err)
    }
  }
}
```

### Pattern 2: Sanitize-on-Write Utility
**What:** A utility function that strips all HTML from string inputs before database storage.
**When to use:** Any user-generated content field before it reaches Prisma.
**Example:**
```javascript
// In api/lib/sanitize.js
const sanitizeHtml = require('sanitize-html')

const STRIP_ALL_OPTIONS = {
  allowedTags: [],
  allowedAttributes: {},
  // Preserve text content, strip all tags
}

function sanitizeText(input) {
  if (typeof input !== 'string') return input
  return sanitizeHtml(input, STRIP_ALL_OPTIONS).trim()
}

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
```

### Pattern 3: Separate JWT Secrets with Per-Function Signing
**What:** Each token type uses its own secret. The verifyToken function accepts a secret parameter to verify the correct token type.
**When to use:** All JWT generation and verification.
**Example:**
```javascript
// In api/middleware/auth.js
const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET
const JWT_EMAIL_SECRET = process.env.JWT_EMAIL_SECRET

function generateAccessToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role, type: 'access' },
    JWT_ACCESS_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  )
}

function generateRefreshToken(user) {
  return jwt.sign(
    { userId: user.id, type: 'refresh' },
    JWT_REFRESH_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  )
}

function verifyAccessToken(token) {
  try { return jwt.verify(token, JWT_ACCESS_SECRET) }
  catch { return null }
}

function verifyRefreshToken(token) {
  try { return jwt.verify(token, JWT_REFRESH_SECRET) }
  catch { return null }
}

function verifyEmailToken(token) {
  try { return jwt.verify(token, JWT_EMAIL_SECRET) }
  catch { return null }
}
```

### Pattern 4: Database-Backed Refresh Token Rotation with Replay Detection
**What:** Refresh tokens are stored in the database. Each refresh creates a new token and revokes the old one. Using an already-revoked token triggers family-wide revocation (all user sessions).
**When to use:** The `/api/v1/auth/refresh` endpoint and token generation during login/register.
**Example:**
```javascript
// In services/auth/authService.js
async function refreshTokens(refreshToken, context = {}) {
  // 1. Verify JWT signature using refresh secret
  const payload = verifyRefreshToken(refreshToken)
  if (!payload) throw new AuthError('INVALID_TOKEN', 'Invalid or expired refresh token')

  // 2. Hash the token and look up in DB
  const tokenHash = hashToken(refreshToken)
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  })

  if (!storedToken) {
    throw new AuthError('INVALID_TOKEN', 'Refresh token not found')
  }

  // 3. REPLAY DETECTION: If token is already revoked, someone reused it
  if (storedToken.isRevoked) {
    // Revoke ALL sessions for this user (assume compromise)
    await prisma.refreshToken.updateMany({
      where: { userId: storedToken.userId },
      data: { isRevoked: true, revokedAt: new Date(), revokedReason: 'replay_detected' },
    })
    authLogger.warn({
      event: 'refresh_token_replay',
      userId: storedToken.userId,
    }, 'Refresh token replay detected -- all sessions revoked')
    throw new AuthError('TOKEN_REPLAY', 'Security violation detected. Please log in again.')
  }

  // 4. Revoke the current token
  await prisma.refreshToken.update({
    where: { id: storedToken.id },
    data: { isRevoked: true, revokedAt: new Date(), revokedReason: 'rotated' },
  })

  // 5. Generate new tokens and store new refresh token
  const user = await prisma.user.findUnique({ where: { id: payload.userId } })
  const newAccessToken = generateAccessToken(user)
  const newRefreshToken = generateRefreshToken(user)

  await storeRefreshToken(newRefreshToken, user.id, storedToken.family)

  return { accessToken: newAccessToken, refreshToken: newRefreshToken }
}
```

### Pattern 5: CSRF with Double Submit Cookie (csrf-csrf)
**What:** Stateless CSRF protection using HMAC-signed cookie + header comparison.
**When to use:** All state-changing (POST/PUT/PATCH/DELETE) cookie-authenticated endpoints.
**Example:**
```javascript
// In api/middleware/csrf.js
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
  },
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
})

module.exports = { doubleCsrfProtection, generateCsrfToken }
```

### Anti-Patterns to Avoid
- **Using the same JWT secret for all token types:** Compromising one secret compromises all token types. Always use separate secrets.
- **Stateless refresh tokens without DB tracking:** Makes replay detection and session revocation impossible. Always store refresh tokens in the database.
- **Sanitizing on read instead of write:** Dirty data persists in the database and every read path must remember to sanitize. Sanitize once on write.
- **Returning detailed validation errors to attackers:** Field-level Zod errors help attackers understand your schema. Return generic "Invalid request" messages.
- **Relying solely on sameSite cookies for CSRF:** While sameSite: strict provides strong protection, it can be bypassed in certain scenarios. Defense in depth with explicit CSRF tokens is the standard.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HTML sanitization | Custom regex strippers | sanitize-html | HTML parsing is notoriously complex; regex can't handle nested tags, encoding, attribute tricks |
| CSRF token generation | Custom token + cookie logic | csrf-csrf | HMAC signing, timing-safe comparison, proper cookie configuration are easy to get wrong |
| Input validation | Manual if/else chains | Zod schemas | Type coercion, nested validation, union types, error formatting -- too many edge cases |
| Token hashing | Custom hash wrappers | crypto.createHash('sha256') | Use Node.js built-in crypto; don't invent hashing schemes |

**Key insight:** Security code has the highest cost of bugs. Every hand-rolled security mechanism is a potential vulnerability. Use audited libraries and follow established patterns.

## Common Pitfalls

### Pitfall 1: Zod Not in package.json
**What goes wrong:** The app imports Zod but it's not declared as a dependency. Works locally if a transitive dependency installs it, but breaks in clean installs or CI.
**Why it happens:** Zod was likely available via a dev tool or IDE extension during initial development.
**How to avoid:** `npm install zod` to add it explicitly. Verify with `node -e "require('zod')"` after clean install.
**Warning signs:** `MODULE_NOT_FOUND` error on `zod` in production/CI builds.

### Pitfall 2: Validation Middleware Returns Field-Level Errors
**What goes wrong:** The current validate middleware formats individual Zod errors as `[{field, message}]` arrays. The user decided on single error messages.
**Why it happens:** The existing code was written before the user decision.
**How to avoid:** Modify the catch block to return `response.badRequest(res, 'Invalid request body')` instead of `response.validationError(res, errors)`.
**Warning signs:** API responses containing arrays of validation field names.

### Pitfall 3: Forgetting to Update All verifyToken Call Sites
**What goes wrong:** After splitting secrets, some code paths still call the old generic `verifyToken()` without specifying which secret to use.
**Why it happens:** Multiple files import `verifyToken`: authService.js (refresh and email), auth middleware (access tokens), emailService.js.
**How to avoid:** Replace the single `verifyToken` export with `verifyAccessToken`, `verifyRefreshToken`, `verifyEmailToken`. Use grep to find all import sites.
**Warning signs:** Token verification succeeds with wrong token type (e.g., using refresh token as access token).

### Pitfall 4: Missing Refresh Token Cleanup
**What goes wrong:** The RefreshToken table grows unbounded as tokens are created on every login/register/refresh.
**Why it happens:** Tokens are created but expired/revoked ones are never deleted.
**How to avoid:** Add a scheduled cleanup job (similar to existing idempotency key cleanup) that deletes expired and revoked tokens older than their max age.
**Warning signs:** Slow queries on the RefreshToken table, database size growth.

### Pitfall 5: CSRF Token Endpoint Not Exposed Before Protection Middleware
**What goes wrong:** The SPA needs to fetch a CSRF token before making mutations, but the CSRF token endpoint itself is CSRF-protected.
**Why it happens:** Middleware ordering issue.
**How to avoid:** Register the `/api/v1/auth/csrf-token` GET endpoint before applying `doubleCsrfProtection` middleware, or use `ignoredMethods: ['GET']` (already the default).
**Warning signs:** 403 errors when the SPA tries to fetch the initial CSRF token.

### Pitfall 6: CSRF Protection Blocking API Key Requests
**What goes wrong:** API key authenticated requests (X-API-Key header) get CSRF-rejected because they don't carry CSRF tokens.
**Why it happens:** CSRF protection should only apply to cookie-authenticated requests, not API key requests.
**How to avoid:** Use the `skipCsrfProtection` option in csrf-csrf config to skip when `req.headers['x-api-key']` is present, since API key auth is not vulnerable to CSRF.
**Warning signs:** API key users getting 403 CSRF errors on mutation endpoints.

### Pitfall 7: Refresh Token Hash Collision Risk
**What goes wrong:** Using the full JWT as the DB lookup key is inefficient. But hashing with a fast hash might have collisions.
**Why it happens:** JWTs are long strings; need a shorter indexed key.
**How to avoid:** Use SHA-256 hash of the full JWT as the unique key. SHA-256 has negligible collision probability.
**Warning signs:** N/A -- this is a design decision, not a runtime issue.

## Code Examples

Verified patterns from official sources:

### Zod Schema with Strip + Coercion (Lenient Mode)
```javascript
// Source: https://zod.dev/api - Objects section
// Zod strips unknown keys by default (no .strip() needed)
const analyzeSchema = z.object({
  body: z.object({
    url: z.string().url(),
    maxComments: z.coerce.number().int().min(1).max(500).optional().default(100),
  }),
})

// Coercion: z.coerce.number() converts "60" -> 60
// Coercion: z.coerce.boolean() converts "true" -> true
// Strip: { url: "...", maxComments: 100, unknownField: "x" } -> { url: "...", maxComments: 100 }
```

### sanitize-html Strip All HTML
```javascript
// Source: https://github.com/apostrophecms/sanitize-html
const sanitizeHtml = require('sanitize-html')

const clean = sanitizeHtml('<script>alert("xss")</script>Hello <b>world</b>', {
  allowedTags: [],
  allowedAttributes: {},
})
// Result: "Hello world"
```

### csrf-csrf Double Submit Cookie Setup
```javascript
// Source: https://github.com/Psifi-Solutions/csrf-csrf
const { doubleCsrf } = require('csrf-csrf')

const { doubleCsrfProtection, generateCsrfToken } = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET,
  getSessionIdentifier: (req) => req.cookies?.accessToken || '',
  cookieOptions: {
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
  },
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  skipCsrfProtection: (req) => {
    // Skip CSRF for API key authenticated requests
    return !!req.headers['x-api-key']
  },
})
```

### Prisma RefreshToken Model
```prisma
model RefreshToken {
  id          Int       @id @default(autoincrement())
  tokenHash   String    @unique @map("token_hash")
  userId      Int       @map("user_id")
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  family      String    // Token family for rotation tracking
  isRevoked   Boolean   @default(false) @map("is_revoked")
  revokedAt   DateTime? @map("revoked_at")
  revokedReason String? @map("revoked_reason") // rotated, replay_detected, logout, admin
  expiresAt   DateTime  @map("expires_at")
  createdAt   DateTime  @default(now()) @map("created_at")

  @@index([userId])
  @@index([family])
  @@index([expiresAt])
  @@map("refresh_tokens")
}
```

### Environment Variable Validation Update
```javascript
// In api/config/validateEnv.js
const requiredVars = {
  always: [
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_EMAIL_SECRET',
    'CSRF_SECRET',
  ],
  // ... production vars
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| csurf (deprecated) | csrf-csrf v4 (Double Submit Cookie) | 2022 (csurf deprecated) | Must use csrf-csrf or csrf-sync, not csurf |
| Single JWT secret for all tokens | Separate secrets per token type | Ongoing best practice | Limits blast radius of secret compromise |
| Stateless refresh tokens | DB-stored with rotation + replay detection | OWASP 2023+ recommendation | Enables revocation and theft detection |
| Sanitize on read | Sanitize on write | Long-standing best practice | Ensures DB always contains clean data |

**Deprecated/outdated:**
- **csurf**: Deprecated since 2022. Use csrf-csrf (stateless) or csrf-sync (session-based) instead.
- **Single JWT_SECRET**: The codebase currently uses one secret for all token types. This must be replaced with three separate secrets.

## CSRF Strategy Recommendation (Claude's Discretion)

**Recommendation: Implement csrf-csrf, but with targeted application.**

**Analysis of the deployment context:**
1. The API uses httpOnly cookies with `sameSite: 'strict'` -- this provides strong baseline CSRF protection.
2. API key users (RapidAPI/Apify) send `X-API-Key` headers and are NOT vulnerable to CSRF (browsers don't auto-send custom headers).
3. Cookie-authenticated users (web UI via Next.js frontend) ARE vulnerable because browsers auto-send cookies.
4. The requirement OWASP-03 explicitly calls for CSRF tokens.

**Implementation approach:**
- Install csrf-csrf and configure for Double Submit Cookie pattern.
- Add a `GET /api/v1/auth/csrf-token` endpoint that returns the CSRF token.
- Apply `doubleCsrfProtection` middleware to cookie-authenticated mutation routes.
- Use `skipCsrfProtection` callback to bypass CSRF checks when `X-API-Key` header is present.
- Add `CSRF_SECRET` to required environment variables.
- Frontend (Next.js) fetches CSRF token on app mount and includes it in the `x-csrf-token` header for all mutations.

## User-Content Fields Audit

Fields that accept user-generated text and are stored in the database:

| Field | Model | Route | Risk Level |
|-------|-------|-------|------------|
| `name` | User | POST /auth/register | MEDIUM - displayed in UI |
| `name` | ApiKey | POST /keys, PATCH /keys/:id | MEDIUM - displayed in dashboard |
| `source` | NewsletterSubscriber | POST /newsletter/subscribe | LOW - admin-only visibility |
| `description` | CreditTransaction | POST /admin/credits/adjust | LOW - admin-only input and visibility |
| `reference` | CreditTransaction | POST /payments/manual | LOW - admin-only input |
| `email` | User, NewsletterSubscriber | Multiple auth/newsletter routes | LOW - structured format, validated |

**Note:** Comment text and video metadata come from the YouTube API (not user input), so they don't need input sanitization. However, they ARE displayed in the UI, so the frontend should ensure proper output encoding (React handles this by default via JSX escaping).

## Routes Validation Status

| Route File | Has Zod Validation | Action Needed |
|------------|-------------------|---------------|
| auth.js | YES | Update error format to single message |
| keys.js | YES | Update error format to single message |
| credits.js | YES | Update error format to single message |
| admin.js | YES | Update error format to single message |
| usage.js | YES | Update error format to single message |
| payments.js | YES | Update error format to single message |
| analyze.js | NO | Add Zod schema, remove manual URL validation |
| videos.js | NO | Add Zod schema for params, remove manual validation |
| leaderboard.js | NO | Add Zod schema for query params and emotion param |
| blog.js | NO | Add Zod schema for query params and slug param |
| newsletter.js | NO | Add Zod schema, remove manual email validation |
| transcriptInsights.js | NO | Add Zod schema for id param |

## Open Questions

1. **CSRF_SECRET environment variable**
   - What we know: csrf-csrf needs a secret for HMAC signing. We will add it as a required env var.
   - What's unclear: Should this be a separate secret or can it derive from one of the JWT secrets?
   - Recommendation: Use a dedicated CSRF_SECRET for defense in depth. Document in .env.example.

2. **Refresh token expiry cleanup interval**
   - What we know: The codebase already has an idempotency key cleanup job running hourly. RefreshToken cleanup can follow the same pattern.
   - What's unclear: How long to keep revoked tokens (for audit trail) vs. deleting them.
   - Recommendation: Delete expired tokens immediately; keep revoked-but-unexpired tokens until their original expiry date passes, then delete.

3. **Migration path for existing JWT_SECRET**
   - What we know: Current users have tokens signed with JWT_SECRET. After migration, all existing tokens will be invalid.
   - What's unclear: Whether to support a grace period with fallback verification.
   - Recommendation: No grace period. Force re-login. The user base is small (pre-launch) and security is the priority. Document the breaking change.

## Sources

### Primary (HIGH confidence)
- Codebase audit: `api/middleware/validate.js`, `api/middleware/auth.js`, `api/routes/auth.js`, `services/auth/authService.js`, `services/auth/emailService.js`, `prisma/schema.prisma`, `api/config/validateEnv.js`, `api/server.js`, and all 12 route files
- [Zod official documentation](https://zod.dev/api) - strip/strict/passthrough modes, coercion
- [csrf-csrf GitHub repository](https://github.com/Psifi-Solutions/csrf-csrf) - v4 API, configuration options, Express.js integration
- [sanitize-html GitHub repository](https://github.com/apostrophecms/sanitize-html) - allowedTags/allowedAttributes configuration
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) - Double Submit Cookie pattern, SameSite limitations
- npm registry: zod@3.25.76, sanitize-html@2.17.1, csrf-csrf@4.0.3

### Secondary (MEDIUM confidence)
- [Auth0 Refresh Token Rotation docs](https://auth0.com/docs/secure/tokens/refresh-tokens/refresh-token-rotation) - token family concept, replay detection pattern
- [PortSwigger SameSite bypass research](https://portswigger.net/web-security/csrf/bypassing-samesite-restrictions) - why sameSite alone is insufficient

### Tertiary (LOW confidence)
- None -- all findings verified with primary or secondary sources.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all libraries verified via npm registry, codebase audit confirms existing patterns
- Architecture: HIGH - patterns derived from existing codebase structure and official library documentation
- Pitfalls: HIGH - identified from codebase audit (Zod not in package.json, field-level errors, single JWT_SECRET)

**Research date:** 2026-02-22
**Valid until:** 2026-03-22 (stable security domain, well-established patterns)
