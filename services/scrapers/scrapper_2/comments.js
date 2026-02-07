const { CommentService } = require('../../../interfaces/comment_service')

class ScraperCommentService extends CommentService {
  constructor() {
    super()
    this.allComments = null
    this.totalCount = 0
  }

  async getComments(videoUrl, _options = {}) {
    // Simulate scraping all comments at once
    this.allComments = await this.scrapeAllComments(videoUrl)
    this.totalCount = this.allComments.length
    return this.allComments
  }

  hasMoreComments() {
    return false // Always false because we get all comments at once
  }

  async getNextComments() {
    // This scraper doesn't support pagination - always returns no more comments
    return { success: true, comments: null, reason: 'NO_PAGINATION_SUPPORT' }
  }

  getTotalAvailCommentsCount() {
    return this.totalCount.toString()
  }

  async scrapeAllComments(_videoUrl) {
    // Implement actual scraping logic here
    return [
      /* All scraped comments */
    ]
  }
}

module.exports = { ScraperCommentService }
