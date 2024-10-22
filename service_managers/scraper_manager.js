// commentServiceManager.js
const {
  InnerTubeCommentService,
} = require('../services/scrapers/innertube/comments')
const {
  ScraperCommentService,
} = require('../services/scrapers/scrapper_2/comments')

class CommentServiceManager {
  constructor({ MAX_BATCHES_LIMIT, MAX_COMMENTS_LIMIT, MAX_COMMENT_LENGTH }) {
    this.services = {
      innerTube: new InnerTubeCommentService({
        MAX_BATCHES_LIMIT,
        MAX_COMMENTS_LIMIT,
        MAX_COMMENT_LENGTH,
      }),
      scraper: new ScraperCommentService(),
    }
    this.currentService = null
  }

  async getComments(serviceType, videoUrl, options) {
    this.currentService = this.services[serviceType]
    if (!this.currentService) {
      throw new Error(`Service type '${serviceType}' not supported.`)
    }
    return await this.currentService.getComments(videoUrl, options)
  }

  async hasMoreComments() {
    if (!this.currentService) {
      throw new Error('No active service. Call getComments first.')
    }
    return await this.currentService.hasMoreComments()
  }

  async getNextComments() {
    if (!this.currentService) {
      throw new Error('No active service. Call getComments first.')
    }
    return await this.currentService.getNextComments()
  }

  getTotalAvailCommentsCount() {
    if (!this.currentService) {
      throw new Error('No active service. Call getComments first.')
    }
    return this.currentService.getTotalAvailCommentsCount()
  }

  shouldFetchNext() {
    if (!this.currentService) {
      throw new Error('No active service. Call getComments first.')
    }

    return this.currentService.shouldFetchNext()
  }

  //   incTotalCommentsFetched(newCount) {
  //     if (!this.currentService) {
  //       throw new Error('No active service. Call getComments first.')
  //     }

  //     return this.currentService.incTotalCommentsFetched(newCount)
  //   }

  //   incTotalBatchesFetched(newCount) {
  //     if (!this.currentService) {
  //       throw new Error('No active service. Call getComments first.')
  //     }

  //     return this.currentService.incTotalBatchesFetched(newCount)
  //   }

  filterComments(parsedComments) {
    if (!this.currentService) {
      throw new Error('No active service. Call getComments first.')
    }

    return this.currentService.filterComments(parsedComments)
  }

  getTotalBatchesFetched() {
    if (!this.currentService) {
      throw new Error('No active service. Call getComments first.')
    }

    return this.currentService.getTotalBatchesFetched()
  }

  getTotalCommentsFetched() {
    if (!this.currentService) {
      throw new Error('No active service. Call getComments first.')
    }

    return this.currentService.getTotalCommentsFetched()
  }

  getCurrentCommentsCount() {
    if (!this.currentService) {
      throw new Error('No active service. Call getComments first.')
    }

    return this.currentService.getCurrentCommentsCount()
  }
}

module.exports = { CommentServiceManager }
