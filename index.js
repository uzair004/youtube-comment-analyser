require('dotenv').config()

const { CommentServiceManager } = require('./service_managers/scraper_manager')
const {
  SentimentServiceManger,
  SENTIMENT_SERVICE_ENUMS,
} = require('./service_managers/sentiment_manager')
const db = require('./db')

// Configuration
const CONFIG = {
  MAX_COMMENTS_LIMIT: 100,
  MAX_BATCHES_LIMIT: 10,
  MAX_COMMENT_LENGTH: 1000,
  SENTIMENT_BATCH_SIZE: 20,
}

class YouTubeCommentAnalyzer {
  constructor() {
    this.commentManager = new CommentServiceManager({
      MAX_BATCHES_LIMIT: CONFIG.MAX_BATCHES_LIMIT,
      MAX_COMMENTS_LIMIT: CONFIG.MAX_COMMENTS_LIMIT,
      MAX_COMMENT_LENGTH: CONFIG.MAX_COMMENT_LENGTH,
    })

    this.sentimentManager = new SentimentServiceManger({
      geminiApiKey: process.env.GEMINI_API_KEY,
      huggingFaceApiKey: process.env.HUGGING_FACE_API_KEY,
    })
  }

  extractVideoId(url) {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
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
    if (existingVideo && existingVideo.comments.length > 0) {
      console.log(`Video already analyzed, returning cached results`)
      return this.formatResult(existingVideo)
    }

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
      const nextComments = await this.commentManager.getNextComments()
      if (nextComments) {
        allComments = [...allComments, ...nextComments]
      }
    }

    console.log(`Fetched ${allComments.length} comments`)

    // Filter comments by length
    const filteredComments = this.commentManager.filterComments(allComments)
    console.log(`Filtered to ${filteredComments.length} comments`)

    if (filteredComments.length === 0) {
      throw new Error('No comments found for this video')
    }

    // Analyze sentiment
    console.log(`Analyzing sentiment with Gemini...`)
    const commentTexts = filteredComments.map((c) => c.text)

    const metrics = {
      gemini: {
        requests: { minute: 0, day: 0 },
        tokens: { minute: 0, input: 0, output: 0 },
      },
    }

    const sentimentResults = await this.sentimentManager.analyzeComments(
      commentTexts,
      {
        batchSize: CONFIG.SENTIMENT_BATCH_SIZE,
        preferredService: SENTIMENT_SERVICE_ENUMS.GEMINI,
      },
      metrics
    )

    // Merge comments with sentiment results
    const analyzedComments = this.mergeResults(
      filteredComments,
      sentimentResults
    )
    console.log(`Analyzed ${analyzedComments.length} comments`)

    // Save to database
    console.log(`Saving to database...`)
    const video = await db.createVideo(
      videoId,
      `Video ${videoId}`,
      allComments.length
    )
    await db.saveComments(video.id, analyzedComments)

    // Fetch complete result
    const savedVideo = await db.getVideoById(video.id)
    return this.formatResult(savedVideo)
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

    for (const comment of video.comments) {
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
        totalComments: video.totalComments,
        analyzedAt: video.analyzedAt,
      },
      totalAnalyzed: video.comments.length,
      emotionCounts,
      commentsByEmotion,
    }
  }
}

// Export for use in API
module.exports = { YouTubeCommentAnalyzer, CONFIG }

// Run if executed directly
if (require.main === module) {
  const analyzer = new YouTubeCommentAnalyzer()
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
