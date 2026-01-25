const express = require('express')
const router = express.Router()
const db = require('../../db')

// Pagination limits
const MAX_LIMIT = 50
const DEFAULT_LIMIT = 10
const MAX_OFFSET = 10000

// Valid blog post types
const VALID_TYPES = ['weekly_roundup', 'emotion_spotlight', 'creator_profile', 'trend_piece']

/**
 * Safely parse and validate pagination parameters
 */
function parsePaginationParams(query) {
  let limit = parseInt(query.limit, 10)
  let offset = parseInt(query.offset, 10)

  // Handle NaN and invalid values
  if (isNaN(limit) || limit < 1) limit = DEFAULT_LIMIT
  if (isNaN(offset) || offset < 0) offset = 0

  // Enforce bounds
  limit = Math.min(limit, MAX_LIMIT)
  offset = Math.min(offset, MAX_OFFSET)

  return { limit, offset }
}

/**
 * GET /api/blog/posts
 * List posts with pagination and optional category filter
 */
router.get('/posts', async (req, res, next) => {
  try {
    const { limit, offset } = parsePaginationParams(req.query)
    const { type } = req.query

    // Build filter conditions
    const where = {}

    // Filter by type if provided
    if (type) {
      if (!VALID_TYPES.includes(type)) {
        return res.status(400).json({
          success: false,
          error: `Invalid type: ${type}`,
          validTypes: VALID_TYPES,
        })
      }
      where.type = type
    }

    // Fetch posts
    const posts = await db.prisma.blogPost.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      take: limit,
      skip: offset,
    })

    // Get total count for pagination
    const total = await db.prisma.blogPost.count({ where })

    res.json({
      success: true,
      data: {
        posts: posts.map((post) => ({
          id: post.id,
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          type: post.type,
          emotion: post.emotion,
          featuredImage: post.featuredImage,
          publishedAt: post.publishedAt,
        })),
        pagination: {
          limit,
          offset,
          total,
          hasMore: offset + posts.length < total,
        },
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/blog/posts/:slug
 * Get single post by slug
 */
router.get('/posts/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params

    // Validate slug format (alphanumeric, hyphens, underscores only)
    if (!/^[a-zA-Z0-9_-]+$/.test(slug)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid slug format',
      })
    }

    const post = await db.prisma.blogPost.findUnique({
      where: { slug },
    })

    if (!post) {
      return res.status(404).json({
        success: false,
        error: 'Post not found',
      })
    }

    res.json({
      success: true,
      data: {
        id: post.id,
        slug: post.slug,
        title: post.title,
        content: post.content,
        excerpt: post.excerpt,
        type: post.type,
        emotion: post.emotion,
        featuredVideoIds: post.featuredVideoIds,
        featuredImage: post.featuredImage,
        publishedAt: post.publishedAt,
        createdAt: post.createdAt,
      },
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router
