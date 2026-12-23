const { analyzeSentimentBatch } = require('../services/llm/sentiment')

const PARALLEL_REQUESTS = 4

class SentimentServiceManager {
  constructor({ analyzeBatch = analyzeSentimentBatch } = {}) {
    this.analyzeBatch = analyzeBatch
  }

  /** Classify comments in batches, a few at a time, keeping their order. */
  async analyzeComments(comments, { batchSize = 50 } = {}) {
    const inputs = []
    for (let i = 0; i < comments.length; i += batchSize) {
      inputs.push(comments.slice(i, i + batchSize))
    }

    const batches = new Array(inputs.length)
    let next = 0
    const worker = async () => {
      while (next < inputs.length) {
        const i = next++
        batches[i] = { comments: await this.analyzeBatch(inputs[i]) }
      }
    }
    await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, worker))
    return { batches }
  }
}

module.exports = { SentimentServiceManager }
