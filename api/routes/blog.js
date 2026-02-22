const express = require('express')
const router = express.Router()
const db = require('../../db')
const { validate, schemas } = require('../middleware/validate')

/**
 * GET /api/blog/posts
 * List posts with pagination and optional category filter
 */
router.get('/posts', validate(schemas.blogQuery), async (req, res, next) => {
  try {
    const { limit, offset, type } = req.query

    // Build filter conditions
    const where = {}

    // Filter by type if provided
    if (type) {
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
router.get('/posts/:slug', validate(schemas.blogSlugParam), async (req, res, next) => {
  try {
    const { slug } = req.params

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
