# Phase 06: Auth & Credits System - Design Document

## Overview

This document outlines the complete design for implementing authentication and a credits-based billing system for the YouTube Comment Analyzer API. The goal is to enable third-party developers to integrate with the API programmatically using API keys and a credit-based consumption model.

---

## 1. System Architecture

### 1.1 User Types

| Type | Description | Capabilities |
|------|-------------|--------------|
| **Anonymous** | Current behavior | Web UI only, IP-based rate limiting |
| **Registered User** | Has account | API keys, credit balance, usage dashboard |
| **Admin** | System admin | User management, stats, manual credit adjustments |

### 1.2 Authentication Flow

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Web UI Auth   │     │  API Key Auth   │     │   Admin Auth    │
│  (Session/JWT)  │     │  (Header-based) │     │  (JWT + Role)   │
└────────┬────────┘     └────────┬────────┘     └────────┬────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │   Auth Middleware       │
                    │   - Validate token/key  │
                    │   - Load user context   │
                    │   - Check permissions   │
                    └────────────┬────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │   Credit Middleware     │
                    │   - Check balance       │
                    │   - Reserve credits     │
                    │   - Deduct on success   │
                    └─────────────────────────┘
```

---

## 2. Database Schema Design

### 2.1 New Tables

#### User Table
```prisma
model User {
  id            Int       @id @default(autoincrement())
  email         String    @unique
  passwordHash  String    @map("password_hash")
  name          String?
  role          String    @default("user") // user, admin
  isActive      Boolean   @default(true) @map("is_active")
  emailVerified Boolean   @default(false) @map("email_verified")
  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")
  lastLoginAt   DateTime? @map("last_login_at")

  // Relations
  apiKeys       ApiKey[]
  creditBalance CreditBalance?
  transactions  CreditTransaction[]
  usageLogs     UsageLog[]

  @@index([email])
  @@map("users")
}
```

#### API Key Table
```prisma
model ApiKey {
  id          Int       @id @default(autoincrement())
  userId      Int       @map("user_id")
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  name        String    // User-defined name for the key
  keyPrefix   String    @map("key_prefix")  // First 8 chars for identification (e.g., "yt_live_")
  keyHash     String    @unique @map("key_hash") // SHA-256 hash of full key

  permissions String[]  @default(["analyze", "read"]) // analyze, read, admin

  isActive    Boolean   @default(true) @map("is_active")
  expiresAt   DateTime? @map("expires_at")
  lastUsedAt  DateTime? @map("last_used_at")
  createdAt   DateTime  @default(now()) @map("created_at")

  // Rate limiting per key
  rateLimit   Int       @default(60) @map("rate_limit") // requests per minute

  // Usage tracking
  usageLogs   UsageLog[]

  @@index([keyHash])
  @@index([userId])
  @@map("api_keys")
}
```

#### Credit Balance Table
```prisma
model CreditBalance {
  id            Int      @id @default(autoincrement())
  userId        Int      @unique @map("user_id")
  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  balance       Int      @default(0) // Current credit balance
  lifetimeUsed  Int      @default(0) @map("lifetime_used")

  // Free tier allocation
  freeCredits   Int      @default(100) @map("free_credits")
  freeUsed      Int      @default(0) @map("free_used")
  freeResetAt   DateTime @default(now()) @map("free_reset_at") // Monthly reset

  updatedAt     DateTime @updatedAt @map("updated_at")

  @@map("credit_balances")
}
```

#### Credit Transaction Table (Audit Trail)
```prisma
model CreditTransaction {
  id          Int      @id @default(autoincrement())
  userId      Int      @map("user_id")
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  type        String   // credit, debit, adjustment, purchase, refund, free_allocation
  amount      Int      // Positive for credit, negative for debit
  balanceAfter Int     @map("balance_after")

  description String?
  reference   String?  // External reference (e.g., Stripe payment ID)
  metadata    Json?    // Additional context

  createdAt   DateTime @default(now()) @map("created_at")

  @@index([userId])
  @@index([createdAt])
  @@index([type])
  @@map("credit_transactions")
}
```

#### Usage Log Table (Per-Request Tracking)
```prisma
model UsageLog {
  id          Int      @id @default(autoincrement())
  userId      Int?     @map("user_id")
  user        User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  apiKeyId    Int?     @map("api_key_id")
  apiKey      ApiKey?  @relation(fields: [apiKeyId], references: [id], onDelete: SetNull)

  endpoint    String   // /api/analyze, /api/videos/:id/transcript-insights/analyze
  method      String   // POST, GET

  // Request details
  requestId   String   @map("request_id")
  ipAddress   String?  @map("ip_address")
  userAgent   String?  @map("user_agent")

  // Resource details
  resourceType String? @map("resource_type") // video, transcript
  resourceId   String? @map("resource_id")   // YouTube video ID

  // Credit consumption
  creditsUsed Int      @default(0) @map("credits_used")

  // Response details
  statusCode  Int      @map("status_code")
  responseTimeMs Int   @map("response_time_ms")

  // Caching
  wasCached   Boolean  @default(false) @map("was_cached")

  createdAt   DateTime @default(now()) @map("created_at")

  @@index([userId])
  @@index([apiKeyId])
  @@index([createdAt])
  @@index([endpoint])
  @@map("usage_logs")
}
```

---

## 3. Credit Consumption Model

### 3.1 Credit Costs

| Operation | Credits | Notes |
|-----------|---------|-------|
| Video Analysis (new) | 10 | Uses Gemini API |
| Video Analysis (cached) | 0 | Already analyzed |
| Transcript Analysis (new) | 5 | Uses Gemini API |
| Transcript Analysis (cached) | 0 | Already analyzed |
| Read Operations | 0 | GET endpoints free |

### 3.2 Credit Tiers

| Tier | Monthly Free | Purchased | Rate Limit |
|------|--------------|-----------|------------|
| Free | 100 credits | - | 10 req/min |
| Starter | 100 credits | Pay-as-you-go | 30 req/min |
| Pro | 100 credits | Prepaid packs | 60 req/min |

### 3.3 Credit Flow

```
Request → Auth Check → Balance Check → Reserve Credits →
  → Process Request →
    → Success: Deduct Credits, Log Usage
    → Failure: Release Reserved Credits
    → Cached: No Deduction
```

---

## 4. API Endpoints Design

### 4.1 Authentication Endpoints

```
POST   /api/v1/auth/register      # Create new account
POST   /api/v1/auth/login         # Get JWT token
POST   /api/v1/auth/logout        # Invalidate token
POST   /api/v1/auth/refresh       # Refresh JWT token
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
GET    /api/v1/auth/verify-email/:token
```

### 4.2 User Endpoints

```
GET    /api/v1/user/profile       # Get current user profile
PATCH  /api/v1/user/profile       # Update profile
DELETE /api/v1/user/account       # Delete account (soft delete)
```

### 4.3 API Key Endpoints

```
GET    /api/v1/keys               # List user's API keys
POST   /api/v1/keys               # Create new API key
GET    /api/v1/keys/:id           # Get key details (without secret)
PATCH  /api/v1/keys/:id           # Update key (name, permissions)
DELETE /api/v1/keys/:id           # Revoke key
POST   /api/v1/keys/:id/regenerate # Regenerate key secret
```

### 4.4 Credits Endpoints

```
GET    /api/v1/credits/balance    # Get current balance
GET    /api/v1/credits/history    # Transaction history
POST   /api/v1/credits/purchase   # Initiate purchase (Stripe)
POST   /api/v1/credits/webhook    # Stripe webhook
```

### 4.5 Usage Endpoints

```
GET    /api/v1/usage              # Usage summary
GET    /api/v1/usage/details      # Detailed usage logs
GET    /api/v1/usage/export       # Export usage data (CSV)
```

### 4.6 Admin Endpoints

```
GET    /api/v1/admin/users        # List all users
GET    /api/v1/admin/users/:id    # User details
PATCH  /api/v1/admin/users/:id    # Update user (role, active)
POST   /api/v1/admin/credits/adjust # Manual credit adjustment
GET    /api/v1/admin/stats        # System statistics
```

---

## 5. Security Considerations

### 5.1 Password Security
- Use bcrypt with cost factor 12
- Minimum 8 characters, require complexity
- Rate limit login attempts (5 per 15 min)

### 5.2 API Key Security
- Generate 32-byte random keys
- Store only SHA-256 hash in database
- Key format: `yt_live_XXXXXXXX` (prefix + 32 random chars)
- Show full key only once at creation
- Support key expiration

### 5.3 JWT Security
- Short-lived access tokens (15 min)
- Long-lived refresh tokens (7 days)
- Store refresh tokens in httpOnly cookies
- Implement token blacklisting for logout

### 5.4 Rate Limiting
- Per-user rate limits
- Per-key rate limits (configurable)
- Sliding window algorithm
- Return rate limit headers

### 5.5 Audit Logging
- Log all auth events
- Log all credit transactions
- Log all admin actions
- Immutable audit trail

---

## 6. Implementation Components

### 6.1 Backend Components

| Component | File | Description |
|-----------|------|-------------|
| Auth Middleware | `api/middleware/auth.js` | JWT/API key validation |
| Credit Middleware | `api/middleware/credits.js` | Balance check, deduction |
| Auth Routes | `api/routes/auth.js` | Registration, login, etc. |
| User Routes | `api/routes/user.js` | Profile management |
| Keys Routes | `api/routes/keys.js` | API key management |
| Credits Routes | `api/routes/credits.js` | Balance, history |
| Usage Routes | `api/routes/usage.js` | Usage tracking |
| Admin Routes | `api/routes/admin.js` | Admin functions |
| Auth Service | `services/auth/authService.js` | Auth business logic |
| Credit Service | `services/credits/creditService.js` | Credit operations |
| Key Generator | `services/auth/keyGenerator.js` | Secure key generation |

### 6.2 Database Migrations

| Migration | Description |
|-----------|-------------|
| `001_create_users` | Users table |
| `002_create_api_keys` | API keys table |
| `003_create_credit_balance` | Credit balances |
| `004_create_credit_transactions` | Transaction history |
| `005_create_usage_logs` | Usage tracking |

### 6.3 Frontend Components (Future)

| Component | Description |
|-----------|-------------|
| Login/Register | Auth forms |
| Dashboard | Usage overview |
| API Keys | Key management UI |
| Credits | Balance, purchase |
| Settings | Profile settings |

---

## 7. Implementation Order

### Phase 6A: Core Authentication
1. Database schema (users, api_keys)
2. Auth middleware (JWT + API key)
3. Auth routes (register, login, logout)
4. API key management routes

### Phase 6B: Credits System
1. Database schema (credit_balance, transactions)
2. Credit middleware
3. Credit service (balance, deduct, add)
4. Credits routes (balance, history)

### Phase 6C: Usage Tracking
1. Database schema (usage_logs)
2. Usage logging middleware
3. Usage routes (summary, details, export)

### Phase 6D: Admin & Dashboard
1. Admin routes
2. Dashboard endpoints
3. Statistics aggregation

### Phase 6E: Payment Integration (Future)
1. Stripe integration
2. Purchase flow
3. Webhook handling

---

## 8. Testing Strategy

### 8.1 Unit Tests
- Password hashing
- Key generation
- JWT creation/validation
- Credit calculations

### 8.2 Integration Tests
- Auth flow (register → login → access)
- Credit flow (check → reserve → deduct)
- API key flow (create → use → revoke)

### 8.3 Security Tests
- SQL injection attempts
- Token manipulation
- Rate limit bypass attempts
- Privilege escalation

---

## 9. References

- [API Key Authentication Best Practices](https://blog.logrocket.com/understanding-api-key-authentication-node-js/)
- [Metered Billing Design](https://www.withorb.com/blog/building-it-yourself-how-to-implement-metered-billing)
- [Credits System with Stripe](https://colorwhistle.com/stripe-saas-credits-billing/)
- [Node.js Security 2025](https://habtesoft.medium.com/securing-your-node-js-applications-in-2025-best-practices-for-authentication-and-authorization-0bd574ae3bb3)
