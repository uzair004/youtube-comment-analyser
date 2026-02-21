# Stack Research: v1.1 Security Hardening

> **Research type:** Stack additions for security hardening milestone
> **Date:** 2026-02-22
> **Scope:** Backend only -- credit tamper-proofing, API protection, OWASP hardening
> **Baseline:** Express.js 4.18 + Node.js 20 + Prisma 5.10 + helmet 8.1 + express-rate-limit 8.2.1 (already in place)
> **Confidence:** HIGH

---

## 1. Executive Summary

The v1.1 security hardening requires surprisingly few new dependencies. The existing stack already covers the basics (helmet, express-rate-limit, cookie-based JWT, Zod validation middleware). The gaps are specific and well-defined:

| Gap | Solution | New Dependency? |
|-----|----------|-----------------|
| Credit deduction race conditions | Prisma `$transaction` with `SELECT FOR UPDATE` | No -- Prisma already installed |
| CSRF protection | `csrf-csrf` (Double Submit Cookie) | **Yes** -- new package |
| XSS sanitization on input | `sanitize-html` | **Yes** -- new package |
| HTTP Parameter Pollution | Custom middleware (3 lines) | No -- hpp is abandoned |
| Per-key rate limiting | `express-rate-limit` keyGenerator customization | No -- already installed |
| Granular abuse detection | `rate-limiter-flexible` | **Yes** -- new package |
| Zod not installed in backend | `zod` added to backend dependencies | **Yes** -- missing dependency |
| Input length/depth limits | Custom middleware | No |

**Total new production dependencies: 4** (`csrf-csrf`, `sanitize-html`, `rate-limiter-flexible`, `zod`). This is a minimal footprint for a comprehensive security hardening.

---

## 2. What Already Exists (Do NOT Re-add)

Before listing additions, here is what the codebase already has and should NOT be duplicated or replaced:

| Existing | Version | Location | Status |
|----------|---------|----------|--------|
| `helmet` | ^8.1.0 | `server.js` L109-119 | Configured with CSP, COEP disabled for sharing. **Needs tightening**, not replacement. |
| `express-rate-limit` | ^8.2.1 | `server.js` L31-99 | Four limiters (api, analyze, auth, read). **Needs per-key enhancement**, not replacement. |
| `cors` | ^2.8.5 | `server.js` L122-141 | Origin whitelist + credentials. **Adequate for current needs.** |
| `cookie-parser` | ^1.4.7 | `server.js` L9 | Required by csrf-csrf. Already installed. |
| `jsonwebtoken` | ^9.0.3 | `middleware/auth.js` | JWT access + refresh tokens. httpOnly cookies. **Keep as-is.** |
| `bcryptjs` | ^3.0.3 | `services/auth/authService.js` | 12 rounds. **Adequate.** |
| Zod validation middleware | N/A | `middleware/validate.js` | Schemas exist but **zod is not in package.json** -- broken dependency. |
| Request ID tracking | N/A | `middleware/errorHandler.js` | crypto.randomBytes(8). **Keep.** |
| Usage logging | N/A | `middleware/usage.js` | Logs IP, user agent, response time. **Keep, enhance for abuse detection.** |
| Credit system | N/A | `services/credits/creditService.js` | **Has race condition** -- deductCredits is NOT atomic. Critical fix needed. |

---

## 3. New Dependencies

### 3.1 csrf-csrf -- CSRF Protection

**Package:** `csrf-csrf`
**Version:** ^4.0.3
**Purpose:** Stateless CSRF protection using the Double Submit Cookie pattern
**Confidence:** HIGH

**Why this package:**
- The old `csurf` package has been deprecated since 2022 due to security vulnerabilities (cookie tossing attacks). `csrf-csrf` is its successor.
- Implements HMAC-based Double Submit Cookie pattern -- works with the existing cookie-based JWT auth without requiring server-side session state.
- Requires `cookie-parser` (already installed in the project).
- 4.0.3 is the current stable release, actively maintained by Psifi Solutions.

**Why NOT alternatives:**
- `csurf` -- DEPRECATED. Known CSRF bypass vulnerability. Do not use.
- `csrf-sync` -- Requires server-side sessions (Synchronizer Token Pattern). This project uses stateless JWT, making Double Submit Cookie the correct pattern.
- Custom implementation -- CSRF is too easy to get wrong. Use a maintained library.

**Integration with existing stack:**
```javascript
// server.js -- after cookie-parser, before routes
const { doubleCsrf } = require('csrf-csrf');
const { doubleCsrfProtection, generateToken } = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET,
  cookieName: '__csrf',
  cookieOptions: { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' },
  getTokenFromRequest: (req) => req.headers['x-csrf-token'],
});

// Apply to state-changing routes only (POST/PUT/DELETE)
// Skip for API key auth (programmatic clients don't use cookies)
```

**Important:** CSRF protection is ONLY needed for cookie-authenticated requests (browser users). API key-authenticated requests (programmatic) should bypass CSRF because they don't use cookies.

**Source:** [csrf-csrf on npm](https://www.npmjs.com/package/csrf-csrf), [GitHub - Psifi-Solutions/csrf-csrf](https://github.com/Psifi-Solutions/csrf-csrf)

---

### 3.2 sanitize-html -- XSS Input Sanitization

**Package:** `sanitize-html`
**Version:** ^2.16.0
**Purpose:** Strip HTML/script tags from user-provided text inputs to prevent stored XSS
**Confidence:** HIGH

**Why this package:**
- The app stores user-generated content (YouTube comment text goes through the analysis pipeline, blog post content, newsletter emails). While comments come from YouTube, other inputs (names, descriptions, custom text) need sanitization.
- `sanitize-html` is the standard Node.js server-side HTML sanitizer. Unlike DOMPurify, it does NOT require a DOM environment (no jsdom dependency), making it lighter for a pure backend use case.
- Allows whitelisting specific safe tags/attributes when needed (e.g., blog content might allow `<b>`, `<i>`, `<a>`).
- OWASP recommends server-side sanitization as a defense-in-depth layer.

**Why NOT alternatives:**
- `DOMPurify` / `isomorphic-dompurify` -- Requires jsdom on the server. Heavier dependency. Better suited when you need to sanitize rich HTML that will be rendered in a browser. For this backend, inputs are mostly plain text strings.
- `xss` (npm) -- Less configurable, smaller community. sanitize-html has broader adoption and more granular control.
- `express-xss-sanitizer` -- Wraps sanitization at the middleware level, but is less configurable and harder to apply selectively.

**Integration with existing stack:**
```javascript
// Create a reusable sanitize utility
const sanitizeHtml = require('sanitize-html');

function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  return sanitizeHtml(input, {
    allowedTags: [],       // Strip ALL HTML for plain text fields
    allowedAttributes: {},
  });
}

// Use in Zod schemas via .transform()
const safeString = z.string().transform(sanitizeInput);
```

**Source:** [sanitize-html on npm](https://www.npmjs.com/package/sanitize-html), [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)

---

### 3.3 rate-limiter-flexible -- Granular Abuse Detection

**Package:** `rate-limiter-flexible`
**Version:** ^5.0.4
**Purpose:** Per-user/per-key rate limiting with atomic counters, abuse pattern detection, and progressive penalties
**Confidence:** HIGH

**Why this package:**
- `express-rate-limit` (already installed) is good for blanket IP-based rate limiting but lacks granular per-user, per-key, per-tier limiting with atomic counters.
- `rate-limiter-flexible` provides atomic increment operations (no race conditions), in-memory blocking (no extra Redis needed for a single-server deployment), and key-based limiting by any identifier (user ID, API key hash, IP + endpoint combo).
- Supports "points" system -- different operations can consume different amounts of rate limit budget (e.g., analyze = 10 points, read = 1 point).
- Can block abusive keys/IPs in-memory after threshold, avoiding repeated store lookups.
- Works with memory, Redis, PostgreSQL, or Prisma as a store. Start with memory, upgrade to Redis if multi-server later.

**Why NOT alternatives:**
- `express-rate-limit` alone -- Already in use for blanket protection. Keep it for the general middleware layer. Use `rate-limiter-flexible` for the granular per-key/per-user layer that `express-rate-limit` doesn't handle well (its keyGenerator approach doesn't support different limits per key).
- `bottleneck` -- Job scheduler, not a rate limiter. Different use case.
- Redis-based custom solution -- Overkill for a solo project on a single server. rate-limiter-flexible's memory store is sufficient and avoids a Redis dependency.

**Integration with existing stack:**
```javascript
const { RateLimiterMemory } = require('rate-limiter-flexible');

// Tier-based limiting
const tierLimits = {
  free:    { points: 20, duration: 3600 },   // 20 requests/hour
  premium: { points: 100, duration: 3600 },  // 100 requests/hour
  admin:   { points: 1000, duration: 3600 }, // 1000 requests/hour
};

// Abuse detection: block after repeated 429s
const abuseLimiter = new RateLimiterMemory({
  points: 10,          // 10 violations allowed
  duration: 86400,     // per day
  blockDuration: 3600, // block for 1 hour after exceeding
});
```

**Source:** [rate-limiter-flexible on npm](https://www.npmjs.com/package/rate-limiter-flexible), [GitHub - animir/node-rate-limiter-flexible](https://github.com/animir/node-rate-limiter-flexible)

---

### 3.4 zod -- Input Validation (Missing Dependency Fix)

**Package:** `zod`
**Version:** ^3.24.2
**Purpose:** Schema-based input validation and type coercion
**Confidence:** HIGH

**Why this version (3.x, not 4.x):**
- The existing `middleware/validate.js` already imports and uses Zod with v3 API patterns (`z.object()`, `.refine()`, `.coerce`). The code is written and working against Zod 3 semantics.
- Zod 4 (4.3.6) was released recently and has API changes. Upgrading to Zod 4 would require rewriting existing schemas -- unnecessary churn for a security milestone.
- **Critical issue:** Zod is imported in `middleware/validate.js` but is NOT listed in the backend `package.json`. This is a latent bug -- it only works if coincidentally resolved through hoisting from the frontend's node_modules. Must be explicitly added.

**Why NOT alternatives:**
- `express-validator` -- Would require rewriting all existing Zod schemas. The project already chose Zod.
- `joi` -- Same issue. Migration cost with no security benefit.

**Integration:** Simply add to package.json. No code changes needed -- the validate.js middleware already uses it.

**Source:** [zod on npm](https://www.npmjs.com/package/zod), [Zod documentation](https://zod.dev)

---

## 4. Existing Dependencies to Reconfigure (No New Install)

### 4.1 helmet -- Security Headers Tightening

**Current state:** Helmet 8.1.0 is installed and configured with a basic CSP. Needs tightening for OWASP compliance.

**What to change:**
```javascript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],  // Needed for inline styles
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https://i.ytimg.com", "https://img.youtube.com"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'none'"],
      frameSrc: ["'none'"],
      formAction: ["'self'"],
      baseUri: ["'self'"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginEmbedderPolicy: false,
  // These are already set by helmet() defaults but worth being explicit:
  strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true, preload: true },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xContentTypeOptions: true,  // nosniff
  xFrameOptions: { action: 'deny' },
}));
```

**Key additions over current config:**
- `formAction`, `baseUri`, `objectSrc`, `mediaSrc`, `frameSrc` directives (currently missing)
- Explicit `upgradeInsecureRequests` for HTTPS enforcement
- Tighter `imgSrc` (only YouTube thumbnail domains, not all HTTPS)
- Explicit HSTS with preload

---

### 4.2 express-rate-limit -- Per-Key Rate Limiting via keyGenerator

**Current state:** Four rate limiters using default IP-based keyGenerator. The `apiKeyRateLimit` middleware in `auth.js` is a no-op stub.

**What to change:**
```javascript
// Enhance the analyze limiter with per-user awareness
const analyzeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => {
    // Rate limit by user if authenticated, IP if anonymous
    if (req.user) return `user:${req.user.id}`;
    if (req.apiKey) return `key:${req.apiKey.id}`;
    return `ip:${req.ip}`;
  },
  // ... rest of config
});
```

This leverages the existing package without adding dependencies. The `apiKeyRateLimit` stub in `auth.js` should be implemented using `rate-limiter-flexible` for the per-key tier-based limits (see 3.3).

---

### 4.3 Prisma -- Atomic Credit Transactions

**Current state:** `creditService.deductCredits()` does a read-then-write with NO transaction wrapping. This is vulnerable to race conditions (double-spend: two concurrent requests both pass the balance check, both deduct, balance goes negative).

**What to change:**
```javascript
// BEFORE (vulnerable):
async function deductCredits(userId, amount, options = {}) {
  const balance = await getOrCreateBalance(userId);       // READ
  // ... check ...
  const newBalance = await prisma.creditBalance.update({  // WRITE
    where: { id: balance.id },
    data: { balance: { decrement: paidDeduction } },
  });
}

// AFTER (atomic):
async function deductCredits(userId, amount, options = {}) {
  return prisma.$transaction(async (tx) => {
    // Lock the row for this transaction
    const balance = await tx.$queryRaw`
      SELECT * FROM credit_balances
      WHERE user_id = ${userId}
      FOR UPDATE
    `;

    if (!balance[0]) throw new CreditError('NO_BALANCE', 'No balance record');

    const availableFree = balance[0].free_credits - balance[0].free_used;
    const totalAvailable = availableFree + balance[0].balance;

    if (totalAvailable < amount) {
      throw new CreditError('INSUFFICIENT_CREDITS', `Need ${amount}, have ${totalAvailable}`);
    }

    // Deduct within same transaction
    const newBalance = await tx.creditBalance.update({
      where: { userId },
      data: {
        freeUsed: { increment: Math.min(amount, availableFree) },
        balance: { decrement: Math.max(0, amount - availableFree) },
        lifetimeUsed: { increment: amount },
      },
    });

    // Record transaction in same atomic unit
    await tx.creditTransaction.create({ ... });

    return newBalance;
  }, {
    isolationLevel: 'Serializable', // Highest isolation for financial operations
  });
}
```

**No new dependency needed.** Prisma 5.10 already supports `$transaction` with interactive transactions and `$queryRaw` for `SELECT FOR UPDATE`.

**Source:** [Prisma Transactions Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/transactions)

---

### 4.4 express.json -- Body Size and Depth Limits

**Current state:** `express.json({ limit: '1mb' })` -- has size limit but no depth/key limit.

**What to add (no dependency):**
```javascript
// Prevent deeply nested JSON payloads (prototype pollution vector)
app.use(express.json({
  limit: '1mb',
  // Reject payloads with too many keys (DoS via large object parsing)
  // Note: express 4.x doesn't have native depth limiting,
  // so add a middleware to check after parsing
}));

// Custom depth-checking middleware
function jsonDepthLimit(maxDepth = 10) {
  return (req, res, next) => {
    if (req.body && typeof req.body === 'object') {
      if (getDepth(req.body) > maxDepth) {
        return res.status(400).json({
          success: false,
          error: { code: 'PAYLOAD_TOO_DEEP', message: 'Request body nesting exceeds limit' },
        });
      }
    }
    next();
  };
}
```

---

## 5. HTTP Parameter Pollution Protection

**Do NOT install `hpp` (v0.2.3, last updated 6 years ago, effectively abandoned).**

Instead, implement a 5-line middleware:

```javascript
function preventParameterPollution(whitelist = []) {
  return (req, res, next) => {
    if (req.query) {
      for (const [key, value] of Object.entries(req.query)) {
        if (Array.isArray(value) && !whitelist.includes(key)) {
          req.query[key] = value[value.length - 1]; // Take last value
        }
      }
    }
    next();
  };
}
```

This replicates hpp's core behavior without adding a stale dependency.

---

## 6. Duplicate Account Prevention

**No new dependency needed.** This is a Prisma schema + service logic concern:

1. **Email normalization** -- Already normalizing to lowercase in `authService.js`. Add Gmail dot-stripping and plus-alias handling.
2. **IP-based registration throttling** -- Use `rate-limiter-flexible` to limit registrations per IP (e.g., 3 accounts per IP per day).
3. **Disposable email detection** -- Maintain a blocklist of known disposable email domains (mailinator, guerrillamail, etc.). No paid service needed for a solo project.

```javascript
// disposable-domains.js -- maintain a list of ~2000 known domains
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'guerrillamail.com', 'tempmail.com',
  'throwaway.email', '10minutemail.com', // ... etc
]);

function isDisposableEmail(email) {
  const domain = email.split('@')[1]?.toLowerCase();
  return DISPOSABLE_DOMAINS.has(domain);
}
```

**Why NOT paid services (Fingerprint, IPQS):**
- Cost-conscious solo project
- Disposable email blocklist + IP throttling + email verification (already implemented) covers 95% of abuse cases
- Device fingerprinting is a Milestone 3+ concern if abuse actually materializes

---

## 7. Replay Attack Prevention

**No new dependency needed.** Use existing infrastructure:

1. **Request nonce** -- Add a `nonce` field to credit-consuming requests. Store recent nonces in an in-memory Set with TTL.
2. **Idempotency key** -- For analyze endpoints, use `X-Idempotency-Key` header. Store in DB or memory cache.
3. **JWT jti claim** -- Already using jsonwebtoken. Add `jti` (JWT ID) claim to tokens and track used refresh tokens.

```javascript
// Simple nonce store (no dependency)
const recentNonces = new Map();
const NONCE_TTL = 5 * 60 * 1000; // 5 minutes

function validateNonce(nonce) {
  if (recentNonces.has(nonce)) return false;
  recentNonces.set(nonce, Date.now());
  // Cleanup old nonces periodically
  if (recentNonces.size > 10000) {
    const cutoff = Date.now() - NONCE_TTL;
    for (const [key, time] of recentNonces) {
      if (time < cutoff) recentNonces.delete(key);
    }
  }
  return true;
}
```

---

## 8. Full Recommended Stack (New + Existing)

### 8.1 New Production Dependencies

| Package | Version | Purpose | Why This Specific Package |
|---------|---------|---------|---------------------------|
| `csrf-csrf` | ^4.0.3 | CSRF protection via Double Submit Cookie | Only maintained CSRF package for stateless Express apps. Successor to deprecated csurf. |
| `sanitize-html` | ^2.16.0 | Server-side XSS input sanitization | Lightweight, no DOM dependency, OWASP-recommended approach. More appropriate than DOMPurify for a pure backend. |
| `rate-limiter-flexible` | ^5.0.4 | Per-user/per-key atomic rate limiting with abuse detection | Supports in-memory + future Redis migration, atomic counters, block-on-abuse. Complements express-rate-limit. |
| `zod` | ^3.24.2 | Input validation schemas (missing dependency fix) | Already used in codebase but not in package.json. Use v3 to match existing code. |

### 8.2 Existing Dependencies to Reconfigure

| Package | Current Version | Change Needed |
|---------|----------------|---------------|
| `helmet` | ^8.1.0 | Tighten CSP directives, add formAction/baseUri/HSTS preload |
| `express-rate-limit` | ^8.2.1 | Add keyGenerator for per-user/per-key awareness |
| `@prisma/client` | ^5.10.0 | Use `$transaction` with `FOR UPDATE` for credit operations |
| `express` | ^4.18.2 | No version change, reconfigure body parser depth limits |
| `cookie-parser` | ^1.4.7 | No change needed -- already required by csrf-csrf |
| `jsonwebtoken` | ^9.0.3 | Add `jti` claim for refresh token replay prevention |

### 8.3 No New Dependencies Needed For

| Concern | Implementation |
|---------|---------------|
| HTTP Parameter Pollution | 5-line custom middleware (hpp package is abandoned) |
| JSON depth limiting | Custom middleware after express.json() |
| Replay attack prevention | In-memory nonce store + idempotency keys |
| Duplicate account detection | Email normalization + disposable domain blocklist + IP throttling |
| Credit tamper-proofing | Prisma $transaction with SELECT FOR UPDATE |
| Audit logging | Enhance existing UsageLog model in Prisma schema |

---

## 9. Installation

```bash
# New production dependencies (backend)
cd /Users/muhammaduzair/Documents/github/experiments/youtube-insights/youtube-comment-analyser
npm install csrf-csrf@^4.0.3 sanitize-html@^2.16.0 rate-limiter-flexible@^5.0.4 zod@^3.24.2

# No new dev dependencies needed
```

---

## 10. Alternatives Considered

| Recommended | Alternative | Why Not |
|-------------|-------------|---------|
| `csrf-csrf` ^4.0.3 | `csurf` | Deprecated, known CSRF bypass vulnerability |
| `csrf-csrf` ^4.0.3 | `csrf-sync` | Requires server-side sessions; this app uses stateless JWT |
| `sanitize-html` ^2.16.0 | `isomorphic-dompurify` | Requires jsdom; heavier for a pure backend that processes mostly plain text |
| `sanitize-html` ^2.16.0 | `xss` (npm) | Less configurable, smaller community |
| `rate-limiter-flexible` ^5.0.4 | Redis-based custom | Overkill for single-server solo project; can migrate later |
| `rate-limiter-flexible` ^5.0.4 | `express-rate-limit` alone | Cannot do per-key tier-based limits with different quotas |
| `zod` ^3.24.2 | `zod` ^4.3.6 | Breaking API changes; existing validate.js uses v3 patterns |
| Custom HPP middleware | `hpp` ^0.2.3 | Abandoned package (6 years, no updates) |
| Disposable email blocklist | Fingerprint/IPQS | Paid services, overkill for solo project |
| Prisma $transaction | Separate Redis locks | Unnecessary complexity; Prisma handles it natively |

---

## 11. What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `csurf` | DEPRECATED. Known security vulnerability (cookie tossing bypass). | `csrf-csrf` ^4.0.3 |
| `hpp` | Abandoned (last update 6 years ago). | Custom 5-line middleware |
| `express-brute` | Abandoned (last update years ago). | `rate-limiter-flexible` |
| `helmet-csp` (standalone) | Helmet 8.x includes CSP configuration natively. | Use `helmet({ contentSecurityPolicy: { ... } })` |
| `express-session` | This app uses stateless JWT. Sessions add server-side state and Redis dependency. | Keep cookie-based JWT |
| `passport.js` | Massive library for auth strategies. This app only needs email/password + API keys. | Keep custom auth middleware |
| Redis (for now) | Solo project, single server. Adds infrastructure dependency. | In-memory stores with rate-limiter-flexible |

---

## 12. Version Compatibility

| Package | Compatible With | Notes |
|---------|----------------|-------|
| `csrf-csrf` ^4.0.3 | `express` ^4.18, `cookie-parser` ^1.4 | Requires cookie-parser registered before CSRF middleware |
| `sanitize-html` ^2.16.0 | Node.js 20+ | Pure JavaScript, no native dependencies |
| `rate-limiter-flexible` ^5.0.4 | Node.js 20+, `@prisma/client` ^5.10 (optional Prisma store) | Start with memory store; Prisma store available for persistence |
| `zod` ^3.24.2 | Node.js 20+, existing `middleware/validate.js` | Must be v3.x to match existing schema code |
| `helmet` ^8.1.0 | `express` ^4.18 | Already installed; config-only changes |
| `express-rate-limit` ^8.2.1 | `express` ^4.18 | Already installed; keyGenerator enhancement only |

---

## 13. Middleware Stack Order

The security middleware order in `server.js` matters. Here is the recommended order after hardening:

```
1. helmet()                          -- Security headers (first, covers all responses)
2. cors()                            -- CORS (before any route handling)
3. express.json({ limit })           -- Body parsing with size limits
4. express.urlencoded({ limit })     -- URL-encoded parsing
5. jsonDepthLimit()                  -- Custom depth checking
6. preventParameterPollution()       -- HPP protection
7. cookie-parser()                   -- Parse cookies (required by csrf-csrf)
8. requestIdMiddleware               -- Request tracking
9. sanitizeInputMiddleware()         -- XSS sanitization on all inputs
10. doubleCsrfProtection             -- CSRF on state-changing routes (skip for API key auth)
11. Rate limiters (express-rate-limit) -- Blanket IP-based rate limits
12. Route handlers with:
    - requireAuth / optionalAuth     -- Authentication
    - Per-key rate limiting           -- rate-limiter-flexible tier-based limits
    - requireCredits                  -- Credit checking (now atomic)
    - Request handler                 -- Business logic
13. notFoundHandler                   -- 404 for undefined routes
14. errorHandler                      -- Centralized error handling (last)
```

---

## 14. Environment Variables to Add

```bash
# CSRF
CSRF_SECRET=<random-32-char-string>   # HMAC secret for CSRF tokens

# Rate limiting tiers (optional, can be hardcoded initially)
RATE_LIMIT_FREE=20                     # Requests per hour for free tier
RATE_LIMIT_PREMIUM=100                 # Requests per hour for premium tier

# Security
NODE_ENV=production                    # Enables secure cookie flags, hides stack traces
```

---

## 15. Prisma Schema Additions

No new models needed, but two additions to existing models:

```prisma
model User {
  // ... existing fields ...

  // NEW: Duplicate account prevention
  emailNormalized  String?  @unique @map("email_normalized")  // Gmail dot-stripped, plus-stripped
  registrationIp   String?  @map("registration_ip")           // IP at registration time

  // NEW: Security audit trail
  lastPasswordChange DateTime? @map("last_password_change")
  failedLoginCount   Int       @default(0) @map("failed_login_count")
  lockedUntil        DateTime? @map("locked_until")
}

model ApiKey {
  // ... existing fields ...

  // NEW: Key scoping
  allowedEndpoints  String[]  @default([]) @map("allowed_endpoints")  // Empty = all endpoints
  allowedIps        String[]  @default([]) @map("allowed_ips")        // Empty = all IPs
}
```

---

## Sources

- [Express.js Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html) -- Official Express security guide
- [csrf-csrf on npm](https://www.npmjs.com/package/csrf-csrf) -- Package documentation
- [csrf-csrf on GitHub](https://github.com/Psifi-Solutions/csrf-csrf) -- Source and configuration guide
- [Veracode: CSRF Vulnerability in csurf](https://www.veracode.com/blog/analysis-and-remediation-guidance-csrf-vulnerability-csurf-expressjs-middleware/) -- Why csurf was deprecated
- [sanitize-html on npm](https://www.npmjs.com/package/sanitize-html) -- Package documentation
- [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) -- Server-side sanitization recommendations
- [rate-limiter-flexible on npm](https://www.npmjs.com/package/rate-limiter-flexible) -- Package documentation
- [rate-limiter-flexible on GitHub](https://github.com/animir/node-rate-limiter-flexible) -- Wiki with examples
- [express-rate-limit Configuration](https://express-rate-limit.mintlify.app/reference/configuration) -- keyGenerator documentation
- [Prisma Transactions Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) -- Interactive transactions and isolation levels
- [Helmet.js](https://helmetjs.github.io/) -- Security headers documentation
- [zod on npm](https://www.npmjs.com/package/zod) -- v3.24.x documentation
- [MDN: Securing APIs with Express rate limiting](https://developer.mozilla.org/en-US/blog/securing-apis-express-rate-limit-and-slow-down/) -- Rate limiting best practices

---
*Stack research for: v1.1 Security Hardening*
*Researched: 2026-02-22*
