const { createClient } = require('./client')
const { CommentService } = require('../../../interfaces/comment_service')
const { ScrapingError, ERROR_CODES } = require('../../../constants/errors')

class InnerTubeCommentService extends CommentService {
  constructor({ MAX_BATCHES_LIMIT, MAX_COMMENTS_LIMIT, MAX_COMMENT_LENGTH }) {
    super()
    this.youtube = null
    this.currentComments = null
    this.MAX_COMMENTS_LIMIT = MAX_COMMENTS_LIMIT
    this.MAX_BATCHES_LIMIT = MAX_BATCHES_LIMIT
    this.totalCommentsFetched = 0
    this.totalBatchesFetched = 0
    this.MAX_COMMENT_LENGTH = MAX_COMMENT_LENGTH
  }

  async initialize() {
    this.youtube = await createClient()
  }

  async getComments(videoUrl, options = {}) {
    if (!this.youtube) await this.initialize()

    const videoId = this.extractVideoIdFromUrl(videoUrl)
    const sortOrder = options.sortOrder || 'TOP_COMMENTS'

    this.currentComments = await this.youtube.getComments(videoId, sortOrder)
    const cmnts = this.parseThreadList(this.currentComments.contents)
    this.incTotalCommentsFetched(cmnts.length)
    this.incTotalBatchesFetched(1)
    return cmnts
  }

  hasMoreComments() {
    return this.currentComments ? this.currentComments.has_continuation : false
  }

  async getNextComments() {
    if (this.hasMoreComments()) {
      try {
        this.currentComments = await this.currentComments.getContinuation()
        const cmnts = this.parseThreadList(this.currentComments.contents)
        this.incTotalCommentsFetched(cmnts.length)
        this.incTotalBatchesFetched(1)
        return { success: true, comments: cmnts }
      } catch (error) {
        // Classify the error
        const errorMessage = error.message?.toLowerCase() || ''

        if (errorMessage.includes('rate limit') || errorMessage.includes('429')) {
          throw new ScrapingError(
            'YouTube rate limit reached. Please try again in a few minutes.',
            ERROR_CODES.RATE_LIMITED,
            true,
            { originalError: error.message }
          )
        }
        if (errorMessage.includes('unavailable') || errorMessage.includes('private') || errorMessage.includes('not found')) {
          throw new ScrapingError(
            'Video is unavailable or private.',
            ERROR_CODES.VIDEO_UNAVAILABLE,
            false,
            { originalError: error.message }
          )
        }
        if (errorMessage.includes('disabled') || errorMessage.includes('comments are turned off')) {
          throw new ScrapingError(
            'Comments are disabled for this video.',
            ERROR_CODES.COMMENTS_DISABLED,
            false,
            { originalError: error.message }
          )
        }
        // Generic network error
        throw new ScrapingError(
          'Failed to fetch comments. Please try again.',
          ERROR_CODES.NETWORK_ERROR,
          true,
          { originalError: error.message }
        )
      }
    }
    return { success: true, comments: null, reason: 'NO_MORE_COMMENTS' }
  }

  getTotalAvailCommentsCount() {
    return this.currentComments
      ? this.currentComments.header.comments_count.text
      : '0'
  }

  // YouTube sends counts as display text: "1,204", "3.4K", or nothing at all
  convertToNumber(value) {
    const units = { K: 1e3, M: 1e6, B: 1e9 }
    const match = String(value ?? '')
      .replace(/,/g, '')
      .trim()
      .match(/^([\d.]+)\s*([KMB]?)$/i)
    if (!match) return 0
    return Math.round(parseFloat(match[1]) * (units[match[2].toUpperCase()] || 1))
  }

  parseThread(commentThread) {
    const {
      comment,
      /* comment_replies_data, replies,*/ has_replies,
      is_moderated_elq_comment,
    } = commentThread

    const {
      comment_id,
      is_pinned,
      content,
      author_is_channel_owner,
      like_count,
      reply_count,
      is_member,
      author,
    } = comment

    const { text } = content

    const author_details = {
      id: author.id,
      name: author.name,
      is_verified: author.is_verified,
      url: author.url,
      thumbnail: author.thumbnails[0],
    }

    return {
      comment_id,
      has_replies,
      is_moderated_elq_comment,
      is_pinned,
      like_count: this.convertToNumber(like_count),
      reply_count: this.convertToNumber(reply_count),
      is_member,
      author_details,
      text,
      author_is_channel_owner,
    }
  }

  parseThreadList(threadList) {
    if (threadList) {
      const comments = Array.isArray(threadList) ? threadList : [...threadList]
      return comments.map((commentThread) => this.parseThread(commentThread))
    } else {
      console.error(`threadList: `, threadList)
      throw new Error('No Comments thread list to parse: ')
    }
  }

  extractVideoIdFromUrl(videoUrl) {
    return videoUrl.split('v=')[1]
  }

  shouldFetchNext() {
    return (
      this.totalCommentsFetched < this.MAX_COMMENTS_LIMIT &&
      this.totalBatchesFetched < this.MAX_BATCHES_LIMIT
    )
  }

  incTotalCommentsFetched(newCount) {
    this.totalCommentsFetched += newCount
  }

  incTotalBatchesFetched(newCount) {
    this.totalBatchesFetched += newCount
  }

  filterComments(parsedComments) {
    return parsedComments.filter(
      (comment) => comment.text.length < this.MAX_COMMENT_LENGTH
    )
  }

  getTotalBatchesFetched() {
    return this.totalBatchesFetched
  }

  getTotalCommentsFetched() {
    return this.totalCommentsFetched
  }

  getCurrentCommentsCount() {
    return this.currentComments.contents.length
  }
}

module.exports = { InnerTubeCommentService }
