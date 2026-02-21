# Phase 10: Credit System Integrity - Research

**Researched:** 2026-02-22
**Domain:** Database transaction integrity, idempotency patterns, disposable email blocking
**Confidence:** HIGH

## Summary

Phase 10 hardens the existing credit system against three attack vectors: race conditions on concurrent deductions, duplicate charges from retried requests, and credit farming via disposable email signups. The current `deductCredits()` function in `services/credits/creditService.js` uses a check-then-deduct pattern (read balance, compare, update) with no transaction wrapper, making it trivially vulnerable to concurrent overdraw. The fix is Prisma interactive transactions with optimistic locking via a version field on the `CreditBalance` model.

For idempotency, the standard pattern is client-generated `Idempotency-Key` headers (UUID v4) stored in a database table with the cached response. Duplicate requests return the stored response without re-processing. This follows the IETF draft `Idempotency-Key` header specification. A lightweight custom middleware is preferred over `express-idempotency` since we need database-backed storage (not in-memory) and the project already has Prisma for persistence.

For disposable email blocking, `disposable-email-domains-js` (v1.21.0, January 2026) provides a well-maintained wrapper around the community-curated `disposable-email-domains` blocklist (4.8k GitHub stars, CC0 license). It exposes a simple `isDisposableEmail(email)` API and auto-syncs with the upstream domain list.

**Primary recommendation:** Use Prisma interactive `$transaction` with a version field for atomic credit deductions, a database-backed idempotency key table with custom Express middleware, and `disposable-email-domains-js` for signup email validation.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Use a comprehensive open-source npm package with 1000+ disposable domains
- Static package bundled with code -- updates come with dependency updates
- Check happens at signup only -- existing accounts with disposable emails are unaffected
- Rejection message is vague/security-minded: "This email address cannot be used for registration" -- does not reveal WHY it was blocked
- Zero credits: block with upgrade prompt -- "Insufficient credits (X remaining, Y required). Upgrade your plan or purchase more credits." with a link/CTA
- Credit-related errors include the user's current balance and the required amount in the response
- Race condition (concurrent deduction): fail with retry hint -- "Request could not be processed. Please try again." -- no silent retry
- Duplicate request (same idempotency key): silently return the original result -- no error, no extra charge

### Claude's Discretion
- Race condition prevention approach (optimistic locking, pessimistic locking, serializable transactions)
- Idempotency key generation strategy (client-generated vs server-assigned)
- Idempotency key storage and expiration
- Transaction isolation level for credit deductions
- Specific npm package choice for disposable email domains

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| CRED-01 | Credit deductions use atomic database transactions (Prisma $transaction) preventing race conditions | Prisma interactive transactions with optimistic locking via version field; confirmed working with Prisma 5.22.0 + PostgreSQL; retry logic for version conflicts |
| CRED-02 | Analysis requests include idempotency keys preventing duplicate charges from retries | Client-generated UUID v4 `Idempotency-Key` header; database-backed storage in new `IdempotencyKey` model; custom middleware returns cached response on duplicate |
| CRED-03 | Signup blocks disposable/throwaway email providers to prevent credit farming | `disposable-email-domains-js` v1.21.0 with blocklist auto-synced from upstream; check in `authService.register()` before user creation |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @prisma/client | 5.22.0 (installed) | Interactive transactions with optimistic locking | Already in project; `$transaction` callback API provides atomic read-modify-write with automatic rollback |
| disposable-email-domains-js | 1.21.0 | Disposable email domain detection | Auto-syncs from community blocklist (4.8k stars), 28 releases, active maintenance as of Jan 2026, simple `isDisposableEmail()` API |
| crypto (Node.js built-in) | N/A | UUID v4 generation for idempotency keys | `crypto.randomUUID()` available since Node 19+; zero dependencies |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| pino | 9.14.0 (installed) | Credit audit logging | Already configured with `creditLogger` child logger for credit operations |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| disposable-email-domains-js | @usex/disposable-email-domains | Larger domain list (79k+) but heavier package with DNS validation features we don't need; disposable-email-domains-js is lighter and sufficient |
| disposable-email-domains-js | disposable-email-domains (raw list) | Just a JSON array -- no helper functions, must write own lookup; the -js wrapper adds `isDisposableEmail()` convenience |
| Custom idempotency middleware | express-idempotency | express-idempotency uses in-memory storage by default, only Mongo adapter available; we use PostgreSQL/Prisma -- custom is cleaner |
| Optimistic locking (version field) | Serializable isolation level | Serializable transactions lock more aggressively, risking deadlocks under load; optimistic locking only fails on actual conflicts, scales better |

**Installation:**
```bash
npm install disposable-email-domains-js
```

## Architecture Patterns

### Recommended Project Structure
```
services/credits/
├── creditService.js          # Modified: deductCredits wrapped in $transaction with version check
├── idempotencyService.js     # NEW: idempotency key storage, lookup, and cleanup
api/middleware/
├── credits.js                # Modified: insufficient credit error includes balance + required amount
├── idempotency.js            # NEW: Express middleware for Idempotency-Key header
services/auth/
├── authService.js            # Modified: register() checks disposable email before user creation
├── emailValidation.js        # NEW: isDisposableEmail helper wrapping disposable-email-domains-js
prisma/
├── schema.prisma             # Modified: version field on CreditBalance, new IdempotencyKey model
```

### Pattern 1: Atomic Credit Deduction with Optimistic Locking
**What:** Wrap the entire read-check-deduct flow in a Prisma interactive transaction. Add a `version` field to `CreditBalance`. The update uses `updateMany` with a `WHERE` clause that includes both `id` and `version`. If the version changed between read and write (another concurrent request modified it), `updateMany` returns `count: 0`, triggering a retry or conflict error.
**When to use:** Every credit deduction operation.
**Example:**
```javascript
// Source: Prisma docs + oneuptime.com/blog optimistic-locking-prisma-nodejs
async function deductCredits(userId, amount, options = {}) {
  const MAX_RETRIES = 3

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        // 1. Read current balance within transaction
        const balance = await tx.creditBalance.findUnique({
          where: { userId },
        })

        if (!balance) throw new CreditError('NO_BALANCE', 'No credit balance found')

        const availableFree = balance.freeCredits - balance.freeUsed
        const totalAvailable = availableFree + balance.balance

        if (totalAvailable < amount) {
          throw new CreditError('INSUFFICIENT_CREDITS',
            `Insufficient credits. Need ${amount}, have ${totalAvailable}`)
        }

        // 2. Calculate deductions (free first, then paid)
        let freeDeduction = Math.min(availableFree, amount)
        let paidDeduction = amount - freeDeduction

        // 3. Atomic update with version check
        const result = await tx.creditBalance.updateMany({
          where: { id: balance.id, version: balance.version },
          data: {
            freeUsed: { increment: freeDeduction },
            balance: { decrement: paidDeduction },
            lifetimeUsed: { increment: amount },
            version: { increment: 1 },
          },
        })

        if (result.count === 0) {
          throw new Error('VERSION_CONFLICT')
        }

        // 4. Record transaction within the same atomic block
        const newTotal = totalAvailable - amount
        await tx.creditTransaction.create({
          data: {
            userId,
            type: 'debit',
            amount: -amount,
            balanceAfter: newTotal,
            description: options.description,
            metadata: options.metadata,
          },
        })

        return { success: true, newBalance: newTotal }
      })
    } catch (err) {
      if (err.message === 'VERSION_CONFLICT' && attempt < MAX_RETRIES - 1) {
        continue // Retry on version conflict
      }
      throw err
    }
  }

  throw new CreditError('CONCURRENT_MODIFICATION',
    'Request could not be processed. Please try again.')
}
```

### Pattern 2: Idempotency Key Middleware
**What:** Client sends `Idempotency-Key: <uuid>` header on POST requests. Middleware checks if key exists in database. If found, returns cached response. If not, processes request and stores response with key. Keys expire after 24 hours.
**When to use:** All credit-consuming POST endpoints (`/api/analyze`, `/api/videos/:id/transcript-insights/analyze`).
**Example:**
```javascript
// Source: MDN Idempotency-Key header + IETF draft-ietf-httpapi-idempotency-key-header
async function idempotencyMiddleware(req, res, next) {
  const key = req.headers['idempotency-key']
  if (!key) return next() // Optional: make required with 400 error

  // Check for existing result
  const existing = await prisma.idempotencyKey.findUnique({
    where: { key },
  })

  if (existing) {
    // Return cached response (silently, as per user decision)
    return res.status(existing.statusCode).json(existing.responseBody)
  }

  // Intercept response to cache it
  const originalJson = res.json.bind(res)
  res.json = async function (body) {
    try {
      await prisma.idempotencyKey.create({
        data: {
          key,
          userId: req.user?.id || null,
          endpoint: req.originalUrl,
          method: req.method,
          statusCode: res.statusCode,
          responseBody: body,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      })
    } catch (err) {
      // P2002 = unique constraint (race condition on same key) -- ignore
      if (err.code !== 'P2002') console.error('Idempotency save error:', err)
    }
    return originalJson(body)
  }

  next()
}
```

### Pattern 3: Disposable Email Check at Signup
**What:** Before creating the user in `authService.register()`, extract the email domain and check it against the disposable email blocklist. Reject with a vague error message.
**When to use:** Only during user registration (POST `/api/v1/auth/register`).
**Example:**
```javascript
// Source: disposable-email-domains-js README
const { isDisposableEmail } = require('disposable-email-domains-js')

async function register({ email, password, name }, context = {}) {
  // Check disposable email BEFORE any other operations
  if (isDisposableEmail(email.toLowerCase())) {
    throw new AuthError('DISPOSABLE_EMAIL',
      'This email address cannot be used for registration')
  }

  // ... existing registration logic
}
```

### Anti-Patterns to Avoid
- **Check-then-act without transaction:** The current `deductCredits()` reads balance in one query, then updates in another -- a second request between them can overdraw. Always wrap in `$transaction`.
- **In-memory idempotency storage:** `express-idempotency` defaults to in-memory cache which is lost on server restart. Use database storage.
- **Revealing disposable email detection:** Telling users "disposable emails are not allowed" teaches them to use non-detected domains. Use a vague message.
- **Catching deduction errors silently:** The current `deductCreditsOnSuccess()` has `.catch((err) => { console.error(...) })` which swallows credit failures. Credit deductions must fail loudly.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Disposable email domain list | Custom domain list or web API lookup | `disposable-email-domains-js` | Community-maintained list of thousands of domains; keeping your own list current is a losing battle |
| UUID v4 generation | Custom random string generator | `crypto.randomUUID()` | Cryptographically secure, RFC 4122 compliant, zero dependencies, built into Node.js |
| Optimistic lock retry logic | Ad-hoc retry loops scattered in handlers | Centralized retry wrapper in creditService | Consistent retry count, backoff, and error handling across all deduction paths |

**Key insight:** The credit deduction race condition is a classic lost-update problem. Database transactions exist specifically for this. The fix is mechanical -- wrap existing logic in `$transaction` with a version check -- not a redesign.

## Common Pitfalls

### Pitfall 1: Forgetting to Use `tx` Client Inside Transaction
**What goes wrong:** Inside `prisma.$transaction(async (tx) => { ... })`, using `prisma.model.update()` instead of `tx.model.update()` executes the query outside the transaction, defeating atomicity.
**Why it happens:** Easy to miss since both `prisma` and `tx` have the same API.
**How to avoid:** Naming convention: always use `tx` as the parameter name. Lint rule or code review check: no bare `prisma.` calls inside `$transaction` callbacks.
**Warning signs:** Race conditions still occur after "fixing" with transactions.

### Pitfall 2: Idempotency Key Reuse Across Different Requests
**What goes wrong:** Client uses the same idempotency key for two different operations (e.g., analyzing video A then video B). The second operation returns video A's cached result.
**Why it happens:** Client-side key generation without tying keys to request content.
**How to avoid:** Store a request fingerprint (hash of endpoint + body) alongside the key. On duplicate key with different fingerprint, return 422 Unprocessable Content per the IETF draft.
**Warning signs:** Users report getting wrong analysis results on retries with different videos.

### Pitfall 3: CreditBalance Version Field Not in Schema
**What goes wrong:** Optimistic locking requires a `version` field on `CreditBalance`. If the migration adds the field with default 0 but existing rows have NULL, `updateMany` WHERE clauses fail silently.
**Why it happens:** Schema migration without considering existing data.
**How to avoid:** Use `@default(1)` in schema, and the migration will set existing rows to 1.
**Warning signs:** All credit deductions fail with version conflict after migration.

### Pitfall 4: Idempotency Keys Never Expire
**What goes wrong:** Idempotency key table grows unbounded, slowing lookups.
**Why it happens:** No cleanup job or TTL enforcement.
**How to avoid:** Add `expiresAt` field with 24-hour TTL. Periodic cleanup via a simple cron-style job or Prisma `deleteMany` on expired keys at startup or on a schedule.
**Warning signs:** Slow idempotency lookups, growing database size.

### Pitfall 5: Credit Deduction After Response (Fire-and-Forget)
**What goes wrong:** The current `creditDeductionMiddleware` intercepts `res.json()` and fires credit deduction as a background promise. If deduction fails, the user got free analysis.
**Why it happens:** Original design prioritized response speed over correctness.
**How to avoid:** Deduct credits inside the transaction BEFORE sending the response. If deduction fails, the entire request fails.
**Warning signs:** Users report getting analysis results without credit deductions appearing.

## Code Examples

Verified patterns from official sources:

### Prisma Interactive Transaction with Isolation Level
```javascript
// Source: https://www.prisma.io/docs/orm/prisma-client/queries/transactions
const { Prisma } = require('@prisma/client')

const result = await prisma.$transaction(
  async (tx) => {
    const balance = await tx.creditBalance.findUnique({
      where: { userId },
    })

    // ... business logic ...

    const updated = await tx.creditBalance.updateMany({
      where: { id: balance.id, version: balance.version },
      data: {
        balance: { decrement: paidDeduction },
        version: { increment: 1 },
      },
    })

    if (updated.count === 0) {
      throw new Error('VERSION_CONFLICT')
    }

    return updated
  },
  {
    maxWait: 2000,  // Max time to acquire transaction (ms)
    timeout: 5000,  // Max transaction runtime (ms)
    // isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted // PostgreSQL default, sufficient with version field
  }
)
```

### IdempotencyKey Prisma Schema
```prisma
// New model for idempotency key storage
model IdempotencyKey {
  id           Int      @id @default(autoincrement())
  key          String   @unique               // UUID v4 from client
  userId       Int?     @map("user_id")       // Which user made the request
  endpoint     String                          // Request URL path
  method       String                          // HTTP method
  fingerprint  String?                         // Hash of request body for conflict detection
  statusCode   Int      @map("status_code")   // Cached response status
  responseBody Json     @map("response_body")  // Cached response JSON
  expiresAt    DateTime @map("expires_at")     // TTL (24 hours default)
  createdAt    DateTime @default(now()) @map("created_at")

  @@index([key])
  @@index([expiresAt])
  @@map("idempotency_keys")
}
```

### CreditBalance Version Field Addition
```prisma
model CreditBalance {
  // ... existing fields ...
  version       Int      @default(1)  // Optimistic locking version

  @@map("credit_balances")
}
```

### Disposable Email Check
```javascript
// Source: https://github.com/mziyut/disposable-email-domains-js
const { isDisposableEmail } = require('disposable-email-domains-js')

// In authService.register():
if (isDisposableEmail(email.toLowerCase())) {
  authLogger.warn({
    event: 'signup_failure',
    email,
    reason: 'disposable_email',
    ip: context.ip,
    requestId: context.requestId,
  }, 'Signup attempt with disposable email blocked')
  throw new AuthError('DISPOSABLE_EMAIL',
    'This email address cannot be used for registration')
}
```

### Idempotency Key Cleanup
```javascript
// Periodic cleanup of expired idempotency keys
async function cleanupExpiredIdempotencyKeys() {
  const result = await prisma.idempotencyKey.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
    },
  })
  if (result.count > 0) {
    creditLogger.info({
      event: 'idempotency_cleanup',
      keysRemoved: result.count,
    }, 'Expired idempotency keys cleaned up')
  }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Pessimistic locking (SELECT FOR UPDATE) | Optimistic locking with version fields | Mainstream since ~2020 | Better throughput; conflicts are rare in most apps |
| Custom idempotency logic per endpoint | `Idempotency-Key` HTTP header (IETF draft) | Draft RFC published 2022, MDN docs 2024 | Standardized header name and semantics across APIs |
| Manual disposable email lists | Community-curated npm packages | Ongoing; disposable-email-domains has 4.8k stars | Thousands of domains maintained by community |
| Serializable isolation for all writes | Default isolation + optimistic locking | Current best practice | Serializable causes more lock contention; version fields provide conflict detection without broad locks |

**Deprecated/outdated:**
- `csurf` package: Deprecated since 2022 (noted in project REQUIREMENTS.md, not relevant to this phase but good to know)
- `SELECT FOR UPDATE` with Prisma: Prisma does not expose `SELECT FOR UPDATE` directly; `updateMany` with version field is the idiomatic Prisma approach for optimistic locking

## Open Questions

1. **Idempotency key cleanup scheduling**
   - What we know: Keys need a 24h TTL and periodic cleanup
   - What's unclear: Best scheduling mechanism for a single-instance Node.js app without Redis/cron
   - Recommendation: Run cleanup on server startup + every hour via `setInterval`. Simple and sufficient for single-instance deployment.

2. **Client-side idempotency key generation**
   - What we know: Keys should be UUID v4, generated by the client, sent in `Idempotency-Key` header
   - What's unclear: Whether the frontend currently sends any request identifiers
   - Recommendation: Frontend changes are likely out of scope for this phase. Server can accept the header when present and work without it. The `requestId` already set on `req` could serve as a fallback, but true idempotency requires client-generated keys. Document the header in API docs and add frontend support later.

3. **Credit deduction timing change**
   - What we know: Current middleware deducts after response (`res.json` intercept, fire-and-forget). Atomic deduction means deducting before/during the transaction.
   - What's unclear: Whether to deduct before analysis (risk: analysis fails, credits already taken) or after (current approach, but with transaction wrapper)
   - Recommendation: Deduct within the same request flow but only after confirming the operation succeeded (not cached). The transaction wraps the deduction + transaction record atomically. If the analysis itself fails, credits are not deducted. Keep the current "deduct on success" pattern but make the deduction itself atomic.

## Sources

### Primary (HIGH confidence)
- Prisma official docs: https://www.prisma.io/docs/orm/prisma-client/queries/transactions -- interactive transactions, isolation levels, optimistic concurrency control
- MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Idempotency-Key -- Idempotency-Key header specification
- disposable-email-domains-js GitHub: https://github.com/mziyut/disposable-email-domains-js -- v1.21.0 (Jan 2026), API, maintenance status
- Prisma version confirmed: 5.22.0 installed in project, `TransactionIsolationLevel` enum verified with all four PostgreSQL levels available

### Secondary (MEDIUM confidence)
- oneuptime.com/blog: https://oneuptime.com/blog/post/2026-01-25-optimistic-locking-prisma-nodejs/view -- optimistic locking implementation patterns with Prisma (Jan 2026, verified against Prisma docs)
- disposable-email-domains repository: https://github.com/disposable-email-domains/disposable-email-domains -- upstream blocklist, 4.8k stars, CC0 license
- IETF draft: https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ -- Idempotency-Key header specification

### Tertiary (LOW confidence)
- express-idempotency npm: https://github.com/VilledeMontreal/express-idempotency -- evaluated but not recommended (in-memory only, no Prisma adapter)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Prisma transactions verified in installed version, disposable-email-domains-js confirmed active
- Architecture: HIGH - Patterns are well-established (optimistic locking, idempotency keys); code examples verified against Prisma docs
- Pitfalls: HIGH - Race condition in current code confirmed by reading `creditService.js`; pitfalls derived from official documentation warnings

**Research date:** 2026-02-22
**Valid until:** 2026-03-22 (30 days -- stable domain, no fast-moving dependencies)
