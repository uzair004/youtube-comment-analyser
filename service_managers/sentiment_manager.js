const { HuggingFaceService, GeminiService } = require('../services/sentiment_analysers')

class SentimentServiceManager {
  constructor(config) {
    this.services = {
      huggingFace: new HuggingFaceService(config.huggingFaceApiKey),
      gemini: new GeminiService(config.geminiApiKey),
    }

    this.limits = {
      huggingFace: { requests: { minute: 60, day: 1000, month: 30000 } },
      gemini: {
        requests: { minute: 15, day: 1500 },
        tokens: { minute: 1000000, input: 1000000, output: 8192 },
      },
      chatgpt: { tokens: { minute: 90000, day: 3000000, month: 90000000 } },
    }
  }

  async analyzeComments(comments, options = {}, metrics = {}) {
    const batchSize = this.determineBatchSize(options)
    const results = {
      updatedMetrics: {},
      batches: [],
    }

    let batchNo = 1

    for (let i = 0; i < comments.length; i += batchSize) {
      const batch = comments.slice(i, i + batchSize)
      const service = this.selectServiceForBatch(batch, options, metrics)
      const batchResults = await this.processBatchWithService(service, batch)
      results.batches.push({
        service,
        originalBatchLength: batch.length,
        batchNo,
        comments: batchResults,
        processedBatchLength: batchResults.length,
      })
      batchNo++
    }

    return results
  }

  determineBatchSize(options) {
    return options.batchSize || 50
  }

  selectServiceForBatch(batch, options, metrics) {
    if (
      options.preferredService &&
      this.isServiceAvailableForBatch(options.preferredService, batch, metrics)
    ) {
      return options.preferredService
    }

    const batchCharacteristics = this.analyzeBatchCharacteristics(batch)

    if (
      batchCharacteristics.allTopLevel &&
      this.isServiceAvailableForBatch(
        SENTIMENT_SERVICE_ENUMS.GEMINI,
        batch,
        metrics
      )
    ) {
      return SENTIMENT_SERVICE_ENUMS.GEMINI
    }

    if (
      batchCharacteristics.averageLength > 500 &&
      this.isServiceAvailableForBatch(
        SENTIMENT_SERVICE_ENUMS.GEMINI,
        batch,
        metrics
      )
    ) {
      return SENTIMENT_SERVICE_ENUMS.GEMINI
    }

    return SENTIMENT_SERVICE_ENUMS.HUGGING_FACE // Default to HuggingFace if no other conditions are met
  }

  analyzeBatchCharacteristics(batch) {
    const totalLength = batch.reduce((sum, comment) => sum + comment.length, 0)
    return {
      averageLength: totalLength / batch.length,
      allTopLevel: batch.every((comment) => comment.isTopLevel),
      totalLength: totalLength,
    }
  }

  isServiceAvailableForBatch(service, batch, metrics) {
    if (!this.services[service]) {
      return false
    }

    const serviceMetrics = metrics[service]
    const limits = this.limits[service]

    if (serviceMetrics && limits) {
      for (const [metricType, metricValues] of Object.entries(serviceMetrics)) {
        for (const [timeFrame, value] of Object.entries(metricValues)) {
          if (value >= limits[metricType][timeFrame]) {
            return false
          }
        }
      }
    }

    if (service === 'gemini' || service === 'chatgpt') {
      const estimatedTokens = this.estimateTokensForBatch(batch)
      if (estimatedTokens > limits.tokens.input) {
        return false
      }
    }

    return true
  }

  async processBatchWithService(service, batch) {
    return this.services[service].analyzeComments(batch)
  }

  async updateMetrics(service, batch, _metrics) {
    // updatedMetrics should be metrics+new numbers
    const metricsUpdate = {
      requests: { minute: 1, day: 1, month: 1 },
    }

    if (service === 'gemini' || service === 'chatgpt') {
      const estimatedTokens = this.estimateTokensForBatch(batch)
      metricsUpdate.tokens = {
        minute: estimatedTokens,
        day: estimatedTokens,
        month: estimatedTokens,
      }
    }

    return metricsUpdate
  }

  estimateTokensForBatch(batch) {
    // A very rough estimate. In practice, you'd use a proper tokenizer.
    const totalText = batch.reduce((text, comment) => text + comment.text, '')
    return Math.ceil(totalText.length / 4)
  }
}

const SENTIMENT_SERVICE_ENUMS = {
  CHATGPT: 'chatgpt',
  GEMINI: 'gemini',
  HUGGING_FACE: 'huggingFace',
}

module.exports = { SentimentServiceManager, SENTIMENT_SERVICE_ENUMS }
