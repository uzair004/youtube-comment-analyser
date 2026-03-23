const { analyzeSentimentBatch } = require('../services/llm/sentiment')

class SentimentServiceManager {
  constructor(_config) {
    // Config param kept for backward compat but no longer used
    // pennyllm router handles provider selection and key rotation
  }

  async analyzeComments(comments, options = {}) {
    const batchSize = options.batchSize || 25
    const results = {
      batches: [],
    }

    let batchNo = 1

    for (let i = 0; i < comments.length; i += batchSize) {
      const batch = comments.slice(i, i + batchSize)
      const batchResults = await analyzeSentimentBatch(batch)
      results.batches.push({
        service: 'pennyllm',
        originalBatchLength: batch.length,
        batchNo,
        comments: batchResults,
        processedBatchLength: batchResults.length,
      })
      batchNo++
    }

    return results
  }
}

module.exports = { SentimentServiceManager }
