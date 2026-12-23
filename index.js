require('dotenv').config()

const { CommentServiceManager } = require('./service_managers/scraper_manager')
const { SentimentServiceManager } = require('./service_managers/sentiment_manager')
const { getVideoInfo } = require('./services/scrapers/innertube/video')
const { getTranscript } = require('./services/scrapers/transcript')
const { analyzeTranscript } = require('./services/llm/transcript')
const { isConfigured } = require('./services/llm/router')
const db = require('./db')
const { ScrapingError, LLMError, ERROR_CODES } = require('./constants/errors')

/**
 * Extract timestamp mentions from comment text (e.g., "2:34", "12:05", "1:23:45")
 * @param {string} text - Comment text
 * @returns {string|null} First timestamp found, or null
 */
function extractTimestamp(text) {
  // Match common timestamp formats: 1:23, 12:34, 1:23:45
  const timestampRegex = /\b(\d{1,2}):(\d{2})(?::(\d{2}))?\b/g
  const match = text.match(timestampRegex)
  return match ? match[0] : null
}

const MAX_COMMENT_LENGTH = 1500
const SENTIMENT_BATCH_SIZE = 50 // comments per LLM request

const positiveInt = (value, fallback) => {
  const n = Number.parseInt(value, 10)
  return n > 0 ? n : fallback
}

/** How many comments to read when nobody says, and the most anyone may ask for */
function commentLimits(env = process.env) {
  const max = positiveInt(env.COMMENTS_MAX, 1000)
  return { default: Math.min(positiveInt(env.COMMENTS_DEFAULT, 200), max), max }
}

function resolveCommentLimit(requested, env = process.env) {
  const limits = commentLimits(env)
  return Math.min(positiveInt(requested, limits.default), limits.max)
}

/**
 * A stored result is good enough unless it stopped at a lower limit than the
 * one asked for now, in which case there may be more comments to read.
 */
function isStoredResultEnough(video, requested) {
  if (!video?.comments?.length) return false
  if (!requested || !video.commentLimit) return true
  const stoppedAtLimit = video.totalComments >= video.commentLimit
  return !stoppedAtLimit || resolveCommentLimit(requested) <= video.commentLimit
}

class YouTubeCommentAnalyzer {
  constructor({ maxComments } = {}) {
    this.requestedComments = maxComments
    this.commentLimit = resolveCommentLimit(maxComments)
    this.commentManager = new CommentServiceManager({
      MAX_BATCHES_LIMIT: Infinity,
      MAX_COMMENTS_LIMIT: this.commentLimit,
      MAX_COMMENT_LENGTH,
    })
    this.sentimentManager = new SentimentServiceManager()
  }

  extractVideoId(url) {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/,
    ]

    for (const pattern of patterns) {
      const match = url.match(pattern)
      if (match) return match[1]
    }

    throw new Error('Invalid YouTube URL or video ID')
  }

  async analyze(videoUrl) {
    console.log(`\nAnalyzing video: ${videoUrl}`)

    // Extract video ID
    const videoId = this.extractVideoId(videoUrl)
    console.log(`Video ID: ${videoId}`)

    // Check if already analyzed
    const existingVideo = await db.getVideoByYoutubeId(videoId)
    if (isStoredResultEnough(existingVideo, this.requestedComments)) {
      console.log(`Video already analyzed, returning cached results`)
      return this.formatResult(existingVideo)
    }

    if (!isConfigured()) {
      throw new LLMError(
        'Analysing a new video needs an LLM key. Set GEMINI_API_KEY in .env (free tier works) and restart.',
        ERROR_CODES.LLM_NOT_CONFIGURED
      )
    }

    // Fetch video metadata
    console.log(`Fetching video metadata...`)
    const videoMetadata = await getVideoInfo(`https://www.youtube.com/watch?v=${videoId}`)
    console.log(`Video: "${videoMetadata.title}"`)

    // Fetch comments
    console.log(`Fetching comments...`)
    let allComments = []

    const initialComments = await this.commentManager.getComments(
      'innerTube',
      `https://www.youtube.com/watch?v=${videoId}`
    )
    allComments = [...initialComments]

    // Fetch more comments if available and within limits
    while (
      this.commentManager.hasMoreComments() &&
      this.commentManager.shouldFetchNext()
    ) {
      try {
        const result = await this.commentManager.getNextComments()
        if (result.success && result.comments) {
          allComments = [...allComments, ...result.comments]
        }
      } catch (error) {
        if (error instanceof ScrapingError) {
          // Log but continue with what we have if retryable and we have some comments
          console.warn(`Scraping warning: ${error.message} (${error.code})`)
          if (!error.retryable || allComments.length === 0) {
            throw error // Re-throw if not retryable or no comments yet
          }
          // Continue with partial results
          console.log(`Continuing with ${allComments.length} comments collected so far`)
          break
        }
        throw error
      }
    }

    // Comments arrive a page at a time, so the last page can overshoot
    allComments = allComments.slice(0, this.commentLimit)
    console.log(`Fetched ${allComments.length} comments`)

    // Filter comments by length
    const filteredComments = this.commentManager.filterComments(allComments)
    console.log(`Filtered to ${filteredComments.length} comments`)

    if (filteredComments.length === 0) {
      throw new Error('No comments found for this video')
    }

    // Analyze sentiment
    console.log(`Analyzing sentiment...`)
    const commentTexts = filteredComments.map((c) => c.text)

    let sentimentResults
    try {
      sentimentResults = await this.sentimentManager.analyzeComments(
        commentTexts,
        { batchSize: SENTIMENT_BATCH_SIZE }
      )
    } catch (error) {
      if (error instanceof LLMError) {
        console.error(`LLM error: ${error.message} (${error.code})`)
        throw error
      }
      throw error
    }

    // Merge comments with sentiment results
    const analyzedComments = this.mergeResults(
      filteredComments,
      sentimentResults
    )
    console.log(`Analyzed ${analyzedComments.length} comments`)

    // Calculate emotion scores
    const { scores: emotionScores, dominant: dominantEmotion } =
      this.calculateEmotionScores(analyzedComments)
    console.log(`Dominant emotion: ${dominantEmotion}`)

    // Save video to database with full metadata
    console.log(`Saving to database...`)
    const video = await db.createVideo({
      youtubeId: videoId,
      title: videoMetadata.title,
      description: videoMetadata.description,
      thumbnailUrl: videoMetadata.thumbnailUrl,
      duration: videoMetadata.duration,
      viewCount: videoMetadata.viewCount,
      likeCount: videoMetadata.likeCount,
      totalComments: allComments.length,
      commentLimit: this.commentLimit,
      category: videoMetadata.category,
      tags: videoMetadata.tags,
      channelId: videoMetadata.channelId,
      channelName: videoMetadata.channelName,
      channelUrl: videoMetadata.channelUrl,
      uploadDate: videoMetadata.uploadDate,
    })

    // Save comments
    await db.saveComments(video.id, analyzedComments)

    // Update emotion scores
    await db.updateEmotionScores(video.id, emotionScores, dominantEmotion)

    // Fetch and save transcript (non-blocking)
    console.log(`Fetching transcript...`)
    try {
      const transcriptData = await getTranscript(videoId)
      if (transcriptData.available) {
        await db.saveTranscript(video.id, {
          language: transcriptData.language,
          content: transcriptData.content,
          segments: transcriptData.segments,
        })
        console.log(`Transcript saved (${transcriptData.content.length} chars)`)

        const insights = await analyzeTranscript(transcriptData, videoMetadata.duration || 0)
        await db.saveTranscriptInsights(video.id, insights)
        console.log(`Transcript insights saved`)
      } else {
        console.log(`Transcript not available: ${transcriptData.error}`)
      }
    } catch (error) {
      console.error(`Transcript step failed:`, error.message)
    }

    // Fetch complete result
    const savedVideo = await db.getVideoById(video.id)
    return this.formatResult(savedVideo)
  }

  /**
   * Calculate emotion distribution scores from analyzed comments
   */
  calculateEmotionScores(comments) {
    const counts = {}
    const total = comments.length

    comments.forEach((c) => {
      if (c.emotion) {
        counts[c.emotion] = (counts[c.emotion] || 0) + 1
      }
    })

    const scores = {}
    Object.keys(counts).forEach((emotion) => {
      scores[emotion] = Math.round((counts[emotion] / total) * 100) / 100
    })

    const dominant =
      Object.keys(scores).length > 0
        ? Object.keys(scores).reduce((a, b) =>
            scores[a] > scores[b] ? a : b
          )
        : null

    return { scores, dominant }
  }

  mergeResults(comments, sentimentResults) {
    const allSentiments = sentimentResults.batches.flatMap((b) => b.comments)

    return comments.map((comment, index) => {
      const sentiment = allSentiments[index] || { emotion: null, certainty: 0 }
      return {
        ...comment,
        emotion: sentiment.emotion,
        certainty: sentiment.certainty,
      }
    })
  }

  formatResult(video) {
    // Group comments by emotion
    const commentsByEmotion = {}

    for (const [index, comment] of video.comments.entries()) {
      const emotion = comment.emotion || 'UNKNOWN'
      if (!commentsByEmotion[emotion]) {
        commentsByEmotion[emotion] = []
      }
      commentsByEmotion[emotion].push({
        id: comment.id,
        text: comment.text,
        authorName: comment.authorName,
        likeCount: comment.likeCount,
        emotion: comment.emotion,
        certainty: comment.certainty,
        isPinned: comment.isPinned,
        authorIsChannelOwner: comment.authorIsChannelOwner,
        // Where the comment sat in the original thread
        context: {
          originalIndex: index,  // Position in original comment order
          hasReplies: comment.hasReplies || false,
          replyCount: comment.replyCount || 0,
          // Extract mentioned timestamp if present (e.g., "2:34" or "12:05")
          mentionedTimestamp: extractTimestamp(comment.text),
        },
      })
    }

    // Get emotion counts
    const emotionCounts = {}
    for (const [emotion, comments] of Object.entries(commentsByEmotion)) {
      emotionCounts[emotion] = comments.length
    }

    return {
      video: {
        id: video.id,
        youtubeId: video.youtubeId,
        title: video.title,
        description: video.description,
        thumbnailUrl: video.thumbnailUrl,
        duration: video.duration,
        viewCount: video.viewCount,
        likeCount: video.likeCount,
        totalComments: video.totalComments,
        category: video.category,
        tags: video.tags,
        channelId: video.channelId,
        channelName: video.channelName,
        channelUrl: video.channelUrl,
        uploadDate: video.uploadDate,
        hasTranscript: video.hasTranscript,
        analyzedAt: video.analyzedAt,
        dominantEmotion: video.dominantEmotion,
        emotionScores: video.emotionScores,
      },
      totalAnalyzed: video.comments.length,
      emotionCounts,
      commentsByEmotion,
    }
  }
}

// Export for use in API
module.exports = {
  YouTubeCommentAnalyzer,
  commentLimits,
  resolveCommentLimit,
  isStoredResultEnough,
}

// Run if executed directly
if (require.main === module) {
  const analyzer = new YouTubeCommentAnalyzer({ maxComments: process.argv[3] })
  const testUrl =
    process.argv[2] || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'

  analyzer
    .analyze(testUrl)
    .then((result) => {
      console.log('\n=== Analysis Complete ===')
      console.log(`Video: ${result.video.youtubeId}`)
      console.log(`Total Comments Analyzed: ${result.totalAnalyzed}`)
      console.log('\nEmotion Distribution:')
      for (const [emotion, count] of Object.entries(result.emotionCounts)) {
        console.log(`  ${emotion}: ${count}`)
      }
    })
    .catch((error) => {
      console.error('Analysis failed:', error.message)
    })
    .finally(() => {
      db.disconnect()
    })
}
