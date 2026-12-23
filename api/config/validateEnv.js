/**
 * Environment Variable Validation
 * Validates required environment variables at startup.
 * LLM keys are optional: without one, stored results still work and only new
 * analyses are refused.
 */

const requiredVars = {
  production: [
    'DATABASE_URL',
    'POSTGRES_PASSWORD',
  ],
  always: [
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_EMAIL_SECRET',
    'CSRF_SECRET',
  ],
}

function validateEnv() {
  const errors = []
  const warnings = []
  const isProduction = process.env.NODE_ENV === 'production'

  // Check always-required vars (critical for security, enforced in all environments)
  const criticalErrors = []
  for (const varName of requiredVars.always) {
    if (!process.env[varName]) {
      criticalErrors.push(`Missing required environment variable: ${varName}. Run "npm run setup" to generate one.`)
    }
  }

  // Check production-only required vars
  const required = isProduction
    ? requiredVars.production
    : []

  for (const varName of required) {
    if (!process.env[varName]) {
      errors.push(`Missing required environment variable: ${varName}`)
    }
  }

  // Validate DATABASE_URL format
  if (process.env.DATABASE_URL) {
    const dbUrl = process.env.DATABASE_URL
    if (!dbUrl.startsWith('postgresql://') && !dbUrl.startsWith('postgres://')) {
      errors.push('DATABASE_URL must be a valid PostgreSQL connection string')
    }
    if (dbUrl.includes('postgres:postgres@') && isProduction) {
      warnings.push('WARNING: Using default database credentials in production!')
    }
  }

  // Validate ALLOWED_ORIGINS format
  if (process.env.ALLOWED_ORIGINS) {
    const origins = process.env.ALLOWED_ORIGINS.split(',')
    for (const origin of origins) {
      if (!origin.startsWith('http://') && !origin.startsWith('https://')) {
        warnings.push(`Invalid origin in ALLOWED_ORIGINS: ${origin}`)
      }
    }
  }

  // Print warnings
  for (const warning of warnings) {
    console.warn(`\x1b[33m${warning}\x1b[0m`)
  }

  // Critical errors cause immediate exit in ALL environments (security-critical vars)
  if (criticalErrors.length > 0) {
    console.error('\x1b[31m=== Critical Environment Validation Failed ===\x1b[0m')
    for (const error of criticalErrors) {
      console.error(`\x1b[31m  - ${error}\x1b[0m`)
    }
    console.error('\x1b[31m===============================================\x1b[0m')
    console.error('See .env.example for required variables')
    process.exit(1)
  }

  // Print non-critical errors and exit in production
  if (errors.length > 0) {
    console.error('\x1b[31m=== Environment Validation Failed ===\x1b[0m')
    for (const error of errors) {
      console.error(`\x1b[31m  - ${error}\x1b[0m`)
    }
    console.error('\x1b[31m=====================================\x1b[0m')
    console.error('See .env.example for required variables')

    if (isProduction) {
      process.exit(1)
    }
  }

  // Print config summary in development (informational only)
  if (!isProduction) {
    console.log('\n=== Environment Config ===')
    console.log(`NODE_ENV: ${process.env.NODE_ENV || 'development'}`)
    console.log(`PORT: ${process.env.PORT || 3456}`)
    console.log(`DATABASE_URL: ${process.env.DATABASE_URL ? '***configured***' : 'NOT SET'}`)
    console.log(`LLM keys: ${['GEMINI_API_KEY', 'GROQ_API_KEY', 'CEREBRAS_API_KEY'].filter((k) => process.env[k]).join(', ') || 'none (new analyses disabled)'}`)
    console.log(`ALLOWED_ORIGINS: ${process.env.ALLOWED_ORIGINS || '*'}`)
    console.log('==========================\n')
  }

  return { errors, warnings }
}

module.exports = { validateEnv }
