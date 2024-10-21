const { CommentService } = require('../../../interfaces/comment_service')

class ScraperCommentService extends CommentService {
  constructor() {
    super()
    this.allComments = null
    this.totalCount = 0
  }

  async getComments(videoUrl, options = {}) {
    // Simulate scraping all comments at once
    this.allComments = await this.scrapeAllComments(videoUrl)
    this.totalCount = this.allComments.length
    return this.allComments
  }

  async hasMoreComments() {
    return false // Always false because we get all comments at once
  }

  async getNextComments() {
    return null // Always null because we don't have pagination
  }

  getTotalAvailCommentsCount() {
    return this.totalCount.toString()
  }

  async scrapeAllComments(videoUrl) {
    // Implement actual scraping logic here
    return [
      /* All scraped comments */
    ]
  }
}

module.exports = { ScraperCommentService }
