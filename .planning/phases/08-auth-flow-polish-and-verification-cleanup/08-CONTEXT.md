# Phase 8: Auth Flow Polish and Verification Cleanup - Context

**Gathered:** 2026-02-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Close audit gaps: fix auth redirects after login/signup, create Phase 2 verification artifact, and clean up ROADMAP tracking. This is a gap closure phase — no new features, only polish and verification of existing work.

</domain>

<decisions>
## Implementation Decisions

### Login redirect
- After successful login, redirect to the previous page the user was on (use returnTo/redirect query param or referrer)
- If no previous page (user navigated directly to /auth), fallback to home page (/)
- Instant redirect — no success toast or delay
- Premium-gated pages should NOT redirect unauthenticated users to /auth; show the locked preview state instead (consistent with Phase 7 approach)

### Signup completion
- After successful signup, switch to the login tab (do NOT auto-login)
- Pre-fill the email field on the login tab with the email they just signed up with
- Show an inline success banner above the login form: "Account created! Log in to continue."
- Email verification is required before login is allowed — send verification email, user must click link before they can authenticate

### Auth error states
- Login failures show inline error text below the form fields (no toast, no shake)
- Error messages are vague for security: always "Invalid email or password" — do not reveal whether an account exists
- After N failed login attempts, show cooldown message: "Too many attempts. Try again in 30 seconds." (surface backend rate limiting to the user)
- Signup validation is as-you-type + on submit: password strength indicator shown live, email format checked on blur, full validation on submit

### Session expiry
- Silent token refresh using refresh token — user never notices expired access token
- If refresh token also fails (expired/revoked), redirect to /auth with returnTo parameter preserving current page
- Nav should reflect logged-in/out state and update when session changes — add if not already present
- Session duration: 7-day refresh token TTL, user re-authenticates weekly

### Claude's Discretion
- Exact refresh token rotation implementation details
- Rate limiting thresholds (number of attempts before cooldown)
- Password strength indicator design/thresholds
- Phase 2 verification approach (mechanical — verify NAV-01–06 and ANIM-03 against codebase)
- ROADMAP progress table cleanup approach

</decisions>

<specifics>
## Specific Ideas

- Login redirect should use a `returnTo` query parameter pattern (e.g., /auth?returnTo=/video/abc) — standard approach
- Success banner after signup: green banner, not a toast — visible and persistent until user interacts with login form
- "Too many attempts" cooldown should show a countdown timer if possible

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 08-auth-flow-polish-and-verification-cleanup*
*Context gathered: 2026-02-21*
