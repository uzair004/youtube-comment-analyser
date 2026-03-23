/**
 * Structured Logger Module
 *
 * Pino-based structured logging with pre-built child loggers
 * for security-related domains (auth, credits, security).
 *
 * - Production: raw JSON to stdout (no pretty printing)
 * - Development: pretty-printed with colors and timestamps
 */

const pino = require('pino')

const isProduction = process.env.NODE_ENV === 'production'

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  ...(isProduction
    ? {}
    : {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
      }),
})

// Pre-built child loggers for security domains
const authLogger = logger.child({ component: 'auth' })
const creditLogger = logger.child({ component: 'credits' })
const securityLogger = logger.child({ component: 'security' })
const llmLogger = logger.child({ component: 'llm' })

module.exports = {
  logger,
  authLogger,
  creditLogger,
  securityLogger,
  llmLogger,
}
