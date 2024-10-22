// commentService.js
class CommentService {
  async getComments(videoUrl, options) {
    throw new Error("Method 'getComments' must be implemented.")
  }

  hasMoreComments() {
    return false
  }

  async getNextComments() {
    return null
  }

  getTotalAvailCommentsCount() {
    return 0
  }

  shouldFetchNext() {
    return null
  }
}

module.exports = { CommentService }
