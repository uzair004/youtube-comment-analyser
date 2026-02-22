# Phase 10: Credit System Integrity - Context

**Gathered:** 2026-02-22
**Status:** Ready for planning

<domain>
## Phase Boundary

Credit deductions are tamper-proof — no race conditions, no duplicate charges, no disposable email farming. This phase hardens the existing credit system with atomic transactions, idempotency keys, and disposable email blocking at signup. New credit features or billing systems are out of scope.

</domain>

<decisions>
## Implementation Decisions

### Disposable email blocking
- Use a comprehensive open-source npm package with 1000+ disposable domains
- Static package bundled with code — updates come with dependency updates
- Check happens at signup only — existing accounts with disposable emails are unaffected
- Rejection message is vague/security-minded: "This email address cannot be used for registration" — does not reveal WHY it was blocked

### Failure responses
- Zero credits: block with upgrade prompt — "Insufficient credits (X remaining, Y required). Upgrade your plan or purchase more credits." with a link/CTA
- Credit-related errors include the user's current balance and the required amount in the response
- Race condition (concurrent deduction): fail with retry hint — "Request could not be processed. Please try again." — no silent retry
- Duplicate request (same idempotency key): silently return the original result — no error, no extra charge

### Claude's Discretion
- Race condition prevention approach (optimistic locking, pessimistic locking, serializable transactions)
- Idempotency key generation strategy (client-generated vs server-assigned)
- Idempotency key storage and expiration
- Transaction isolation level for credit deductions
- Specific npm package choice for disposable email domains

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches for transaction integrity and idempotency patterns.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 10-credit-system-integrity*
*Context gathered: 2026-02-22*
