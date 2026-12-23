/**
 * Input Validation Middleware using Zod
 *
 * Provides schema validation for request body, query params, and URL params.
 */

const { z } = require('zod')
const response = require('../utils/response')

// ============ Common Schemas ============

/**
 * YouTube video ID or URL validation
 */
const youtubeIdSchema = z.string().min(1, 'Video ID is required').refine(
  (val) => {
    // Accept full URL or just the video ID
    const urlPattern = /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    const idPattern = /^[a-zA-Z0-9_-]{11}$/

    return urlPattern.test(val) || idPattern.test(val)
  },
  { message: 'Must be a valid YouTube video ID or URL' }
)

/**
 * Pagination schema
 */
const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  offset: z.coerce.number().int().min(0).max(10000).optional().default(0),
  page: z.coerce.number().int().min(1).optional(),
})

/**
 * Email validation
 */
const emailSchema = z.string().email('Invalid email address')

// ============ Endpoint-Specific Schemas ============

/**
 * Analyze video request
 */
const analyzeVideoSchema = z.object({
  body: z.object({
    videoId: youtubeIdSchema.optional(),
    url: z.string().url().optional(),
    // Capped by COMMENTS_MAX on the server
    maxComments: z.coerce.number().int().min(1).optional(),
  }).refine(
    (data) => data.videoId || data.url,
    { message: 'Either videoId or url is required' }
  ),
})

/**
 * Newsletter subscribe request
 */
const newsletterSubscribeSchema = z.object({
  body: z.object({
    email: emailSchema,
    source: z.string().max(100).optional(),
  }),
})

/**
 * Leaderboard query params
 */
const leaderboardQuerySchema = z.object({
  query: paginationSchema,
})

/**
 * Emotion filter param
 */
const validEmotions = [
  'JOY', 'LOVE', 'SURPRISE', 'SADNESS', 'ANGER', 'FEAR',
  'FUNNY', 'EDUCATIONAL', 'INSPIRING', 'QUESTIONS', 'SUGGESTIONS', 'SPAM'
]

const emotionParamSchema = z.object({
  params: z.object({
    emotion: z.string().transform(v => v.toUpperCase()).refine(
      (v) => validEmotions.includes(v),
      { message: `Must be one of: ${validEmotions.join(', ')}` }
    ),
  }),
})

/**
 * Video ID param
 */
const videoIdParamSchema = z.object({
  params: z.object({
    // Database ID or 11-character YouTube ID
    id: z.string().regex(/^(\d{1,10}|[\w-]{11})$/, 'Invalid video ID'),
  }),
})

/**
 * YouTube ID param (string)
 */
const youtubeIdParamSchema = z.object({
  params: z.object({
    youtubeId: youtubeIdSchema,
  }),
})

/**
 * Blog query params
 */
const blogQuerySchema = z.object({
  query: z.object({
    type: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
    offset: z.coerce.number().int().min(0).optional().default(0),
  }),
})

/**
 * Blog slug param
 */
const blogSlugParamSchema = z.object({
  params: z.object({
    slug: z.string().min(1).max(200),
  }),
})

// ============ Middleware Factory ============

/**
 * Creates validation middleware for a given schema
 * @param {z.ZodSchema} schema - Zod schema to validate against
 * @returns Express middleware function
 */
function validate(schema) {
  return (req, res, next) => {
    try {
      // Build object to validate based on what schema expects
      const toValidate = {}
      if (schema.shape?.body) toValidate.body = req.body
      if (schema.shape?.query) toValidate.query = req.query
      if (schema.shape?.params) toValidate.params = req.params

      // Parse and validate
      const result = schema.parse(toValidate)

      // Merge validated data back into request
      if (result.body) req.body = result.body
      if (result.query) req.query = result.query
      if (result.params) req.params = result.params

      next()
    } catch (err) {
      if (err instanceof z.ZodError) {
        return response.badRequest(res, 'Invalid request body')
      }

      // Unknown error
      next(err)
    }
  }
}

/**
 * Validates only the request body
 * @param {z.ZodSchema} bodySchema - Zod schema for body
 */
function validateBody(bodySchema) {
  return validate(z.object({ body: bodySchema }))
}

/**
 * Validates only query parameters
 * @param {z.ZodSchema} querySchema - Zod schema for query
 */
function validateQuery(querySchema) {
  return validate(z.object({ query: querySchema }))
}

/**
 * Validates only URL parameters
 * @param {z.ZodSchema} paramsSchema - Zod schema for params
 */
function validateParams(paramsSchema) {
  return validate(z.object({ params: paramsSchema }))
}

module.exports = {
  // Middleware factories
  validate,
  validateBody,
  validateQuery,
  validateParams,

  // Pre-built schemas
  schemas: {
    youtubeId: youtubeIdSchema,
    pagination: paginationSchema,
    email: emailSchema,
    analyzeVideo: analyzeVideoSchema,
    newsletterSubscribe: newsletterSubscribeSchema,
    leaderboardQuery: leaderboardQuerySchema,
    emotionParam: emotionParamSchema,
    videoIdParam: videoIdParamSchema,
    youtubeIdParam: youtubeIdParamSchema,
    blogQuery: blogQuerySchema,
    blogSlugParam: blogSlugParamSchema,
  },

  // Zod instance for custom schemas
  z,
}
