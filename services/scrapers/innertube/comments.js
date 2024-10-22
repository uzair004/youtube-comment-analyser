const { Innertube } = require('youtubei.js')
const { CommentService } = require('../../../interfaces/comment_service')

class InnerTubeCommentService extends CommentService {
  constructor({ MAX_BATCHES_LIMIT, MAX_COMMENTS_LIMIT, MAX_COMMENT_LENGTH }) {
    super()
    this.youtube = null
    this.currentComments = null
    this.MAX_COMMENTS_LIMIT = MAX_COMMENTS_LIMIT
    this.MAX_BATCHES_LIMIT = MAX_BATCHES_LIMIT
    this.totalCommentsFetched = null
    this.totalBatchesFetched = null
    this.MAX_COMMENT_LENGTH = MAX_COMMENT_LENGTH
  }

  async initialize() {
    this.youtube = await Innertube.create({ retrieve_player: false })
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

  async hasMoreComments() {
    return this.currentComments ? this.currentComments.has_continuation : false
  }

  async getNextComments() {
    if (await this.hasMoreComments()) {
      try {
        this.currentComments = await this.currentComments.getContinuation()
        const cmnts = this.parseThreadList(this.currentComments.contents)
        this.incTotalCommentsFetched(cmnts.length)
        this.incTotalBatchesFetched(1)
        return cmnts
      } catch (error) {
        console.error('Error fetching next comments:', error)
        return null
      }
    }
    return null
  }

  getTotalAvailCommentsCount() {
    return this.currentComments
      ? this.currentComments.header.comments_count.text
      : '0'
  }

  convertToNumber(str) {
    const units = {
      K: 1000,
      M: 1000000,
      B: 1000000000,
    }

    // Use a regular expression to separate the number and the unit
    const regex = /^([\d.]+)([KMB]?)$/i
    const match = str.match(regex)

    if (match) {
      const number = parseFloat(match[1]) // Extract the numeric part
      const unit = match[2] // Extract the unit part (if any)

      // Multiply the numeric part by the corresponding unit (default is 1 if no unit)
      return number * (units[unit] || 1)
    }

    // Return NaN if the input doesn't match the expected format
    return NaN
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
      like_count: +like_count,
      reply_count: +reply_count,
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
