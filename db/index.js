const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

// Valid emotion keys for query whitelist validation
const VALID_EMOTIONS = [
  'JOY', 'LOVE', 'SURPRISE', 'SADNESS', 'ANGER', 'FEAR',
  'FUNNY', 'EDUCATIONAL', 'INSPIRING', 'QUESTIONS', 'SUGGESTIONS', 'SPAM'
]

/**
 * Create or update a video with full metadata
 * @param {Object} videoData - Video metadata from scraper
 */
async function createVideo(videoData) {
  const {
    youtubeId,
    title,
    description,
    thumbnailUrl,
    duration,
    viewCount,
    likeCount,
    totalComments,
    commentLimit,
    category,
    tags,
    channelId,
    channelName,
    channelUrl,
    uploadDate,
  } = videoData

  return prisma.video.upsert({
    where: { youtubeId },
    update: {
      title,
      description,
      thumbnailUrl,
      duration,
      viewCount,
      likeCount,
      totalComments,
      commentLimit,
      category,
      tags: tags || [],
      channelId,
      channelName,
      channelUrl,
      uploadDate,
      analyzedAt: new Date(),
      requestCount: { increment: 1 },
    },
    create: {
      youtubeId,
      title,
      description,
      thumbnailUrl,
      duration,
      viewCount,
      likeCount,
      totalComments,
      commentLimit,
      category,
      tags: tags || [],
      channelId,
      channelName,
      channelUrl,
      uploadDate,
    },
  })
}

/**
 * Update video with computed emotion scores
 */
async function updateEmotionScores(videoId, emotionScores, dominantEmotion) {
  return prisma.video.update({
    where: { id: videoId },
    data: {
      emotionScores,
      dominantEmotion,
    },
  })
}

/**
 * Save or update transcript for a video
 */
async function saveTranscript(videoId, transcriptData) {
  const { language, content, segments } = transcriptData

  // Update video to mark as having transcript
  await prisma.video.update({
    where: { id: videoId },
    data: { hasTranscript: true },
  })

  return prisma.transcript.upsert({
    where: { videoId },
    update: {
      language,
      content,
      segments,
    },
    create: {
      videoId,
      language,
      content,
      segments,
    },
  })
}

// ============ Transcript Insights Functions ============

/**
 * Save transcript insights after analysis
 * @param {number} videoId - The video ID
 * @param {Object} insights - The analysis results
 */
async function saveTranscriptInsights(videoId, insights) {
  const {
    keyPoints,
    creatorCTAs,
    viewerTakeaways,
    references,
    overallTone,
    toneSegments,
    topicSegments,
  } = insights

  return prisma.transcriptInsights.upsert({
    where: { videoId },
    update: {
      keyPoints,
      creatorCTAs,
      viewerTakeaways,
      references,
      overallTone,
      toneSegments,
      topicSegments,
      analyzedAt: new Date(),
    },
    create: {
      videoId,
      keyPoints,
      creatorCTAs,
      viewerTakeaways,
      references,
      overallTone,
      toneSegments,
      topicSegments,
    },
  })
}

/**
 * Get transcript insights for a video
 * @param {number} videoId - The video ID
 */
async function getTranscriptInsights(videoId) {
  return prisma.transcriptInsights.findUnique({
    where: { videoId: parseInt(videoId) },
  })
}

/**
 * Check if transcript insights exist for a video
 * @param {number} videoId - The video ID
 * @returns {boolean}
 */
async function hasTranscriptInsights(videoId) {
  const insights = await prisma.transcriptInsights.findUnique({
    where: { videoId: parseInt(videoId) },
    select: { id: true },
  })
  return !!insights
}

/**
 * Delete transcript insights (for re-analysis)
 * @param {number} videoId - The video ID
 */
async function deleteTranscriptInsights(videoId) {
  return prisma.transcriptInsights.delete({
    where: { videoId: parseInt(videoId) },
  })
}

async function saveComments(videoId, comments) {
  const operations = comments.map((comment) =>
    prisma.comment.upsert({
      where: { youtubeCommentId: comment.comment_id },
      update: {
        text: comment.text,
        authorName: comment.author_details?.name,
        authorId: comment.author_details?.id,
        likeCount: comment.like_count || 0,
        replyCount: comment.reply_count || 0,
        isPinned: comment.is_pinned || false,
        isMember: comment.is_member || false,
        authorIsChannelOwner: comment.author_is_channel_owner || false,
        emotion: comment.emotion,
        certainty: comment.certainty,
      },
      create: {
        videoId,
        youtubeCommentId: comment.comment_id,
        text: comment.text,
        authorName: comment.author_details?.name,
        authorId: comment.author_details?.id,
        likeCount: comment.like_count || 0,
        replyCount: comment.reply_count || 0,
        isPinned: comment.is_pinned || false,
        isMember: comment.is_member || false,
        authorIsChannelOwner: comment.author_is_channel_owner || false,
        emotion: comment.emotion,
        certainty: comment.certainty,
      },
    })
  )

  return prisma.$transaction(operations)
}

async function getVideoByYoutubeId(youtubeId) {
  return prisma.video.findUnique({
    where: { youtubeId },
    include: {
      comments: {
        orderBy: { likeCount: 'desc' },
      },
      transcript: true,
    },
  })
}

async function getVideoById(id) {
  return prisma.video.findUnique({
    where: { id: parseInt(id) },
    include: {
      comments: {
        orderBy: { likeCount: 'desc' },
      },
      transcript: true,
    },
  })
}

/**
 * Look a video up by database ID or 11-character YouTube ID
 */
async function findVideo(id) {
  return /^[\w-]{11}$/.test(id) ? getVideoByYoutubeId(id) : getVideoById(id)
}

/**
 * Cosine similarity between two emotion score maps (1 = identical mix)
 */
function emotionSimilarity(a, b) {
  const dot = VALID_EMOTIONS.reduce((sum, e) => sum + (a[e] || 0) * (b[e] || 0), 0)
  const norm = (s) => Math.sqrt(VALID_EMOTIONS.reduce((sum, e) => sum + (s[e] || 0) ** 2, 0))
  return dot / (norm(a) * norm(b) || 1)
}

/**
 * Videos with the closest emotional fingerprint to the given one
 */
async function getSimilarVideos(video, limit = 4) {
  if (!video.emotionScores) return []
  const candidates = await prisma.video.findMany({
    where: { id: { not: video.id }, dominantEmotion: { not: null } },
    orderBy: { analyzedAt: 'desc' },
    take: 200,
  })
  return candidates
    .map((v) => ({ ...v, similarity: emotionSimilarity(video.emotionScores, v.emotionScores || {}) }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit)
}

async function getAllVideos() {
  return prisma.video.findMany({
    orderBy: { analyzedAt: 'desc' },
    include: {
      _count: {
        select: { comments: true },
      },
    },
  })
}

// ============ Leaderboard Queries ============

/**
 * Get top videos by a specific emotion
 * @param {string} emotion - The emotion to filter by
 * @param {number} limit - Number of videos to return
 * @param {number} offset - Offset for pagination
 */
async function getTopVideosByEmotion(emotion, limit = 10, offset = 0) {
  // Defense-in-depth: Validate emotion against whitelist even if route already validated
  const emotionKey = emotion.toUpperCase()
  if (!VALID_EMOTIONS.includes(emotionKey)) {
    throw new Error(`Invalid emotion: ${emotionKey}`)
  }

  // Validate pagination params are integers within bounds
  const safeLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 100)
  const safeOffset = Math.max(0, parseInt(offset, 10) || 0)

  return prisma.$queryRaw`
    SELECT
      v.*,
      (v.emotion_scores->>${emotionKey}::text)::float as emotion_score
    FROM videos v
    WHERE v.emotion_scores->>${emotionKey}::text IS NOT NULL
    ORDER BY emotion_score DESC
    LIMIT ${safeLimit}
    OFFSET ${safeOffset}
  `
}

/**
 * Get recently analyzed videos
 */
async function getRecentVideos(limit = 10, offset = 0) {
  return prisma.video.findMany({
    orderBy: { analyzedAt: 'desc' },
    take: limit,
    skip: offset,
    include: {
      _count: {
        select: { comments: true },
      },
    },
  })
}

/**
 * Get most popular (most requested) videos
 */
async function getPopularVideos(limit = 10, offset = 0) {
  return prisma.video.findMany({
    orderBy: { requestCount: 'desc' },
    take: limit,
    skip: offset,
    include: {
      _count: {
        select: { comments: true },
      },
    },
  })
}

/**
 * Get leaderboard data for all emotion categories
 * Optimized: Single query fetches all videos, then groups by emotion in memory
 */
async function getLeaderboard(limit = 10) {
  const emotions = [
    'FUNNY',
    'LOVE',
    'EDUCATIONAL',
    'INSPIRING',
    'ANGER',
    'SURPRISE',
    'JOY',
    'SADNESS',
    'FEAR',
    'QUESTIONS',
  ]

  // Single query to fetch all videos with emotion scores
  const allVideos = await prisma.video.findMany({
    where: {
      emotionScores: {
        not: null,
      },
      dominantEmotion: {
        not: null,
      },
    },
    orderBy: { analyzedAt: 'desc' },
  })

  // Group and sort by each emotion in memory (much faster than N queries)
  const leaderboard = {}

  for (const emotion of emotions) {
    const sorted = allVideos
      .filter((v) => v.emotionScores && v.emotionScores[emotion] > 0)
      .sort((a, b) => (b.emotionScores[emotion] || 0) - (a.emotionScores[emotion] || 0))
      .slice(0, limit)

    if (sorted.length > 0) {
      leaderboard[emotion] = sorted
    }
  }

  return leaderboard
}

async function getEmotionSummary(videoId) {
  const comments = await prisma.comment.groupBy({
    by: ['emotion'],
    where: { videoId: parseInt(videoId) },
    _count: { emotion: true },
  })

  return comments.reduce((acc, item) => {
    if (item.emotion) {
      acc[item.emotion] = item._count.emotion
    }
    return acc
  }, {})
}

async function disconnect() {
  await prisma.$disconnect()
}

module.exports = {
  prisma,
  createVideo,
  updateEmotionScores,
  saveTranscript,
  saveComments,
  getVideoByYoutubeId,
  getVideoById,
  findVideo,
  getSimilarVideos,
  emotionSimilarity,
  getAllVideos,
  getEmotionSummary,
  // Leaderboard queries
  getTopVideosByEmotion,
  getRecentVideos,
  getPopularVideos,
  getLeaderboard,
  // Transcript insights
  saveTranscriptInsights,
  getTranscriptInsights,
  hasTranscriptInsights,
  deleteTranscriptInsights,
  disconnect,
}
