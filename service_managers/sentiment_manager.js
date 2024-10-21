const {
  ChatGPTService,
  HuggingFaceService,
  GeminiService,
} = require('../services/sentiment_analysers')

class SentimentServiceManger {
  constructor(config) {
    this.services = {
      huggingFace: new HuggingFaceService(config.huggingFaceApiKey),
      gemini: new GeminiService(config.geminiApiKey),
      // chatgpt: new ChatGPTService(config.chatgptApiKey),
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

  async analyzeComments(comments, options = {}, metrics) {
    const batchSize = this.determineBatchSize(options)
    const results = {
      /*analyzedComments: [],*/ updatedMetrics: {},
      batches: [],
    }

    // TODO: we can extract the batch creation code to separate method
    // so caller can create batches first and invoke analyzeComments for each batch

    let batchNo = 1

    for (let i = 0; i < comments.length; i += batchSize) {
      const batch = comments.slice(i, i + batchSize)
      const service = this.selectServiceForBatch(batch, options, metrics)
      // TODO: can be refactored to promise.all later
      const batchResults = await this.processBatchWithService(service, batch)
      // results.updatedMetrics = this.updateMetrics(service, batch, metrics)
      // results.analyzedComments.push(...batchResults)
      results.batches.push({
        service,
        originalBatchLength: batch.length,
        batchNo,
        comments: batchResults,
        processedBatchLength: batchResults.length,
      })
      batchNo++
    }

    // TODO: if error happened push a similar object,
    // with comments empty to let caller handle the failed batch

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
    console.log(`batch: `, batch)
    const totalLength = batch.reduce((sum, comment) => sum + comment.length, 0)
    return {
      averageLength: totalLength / batch.length,
      allTopLevel: batch.every((comment) => comment.isTopLevel),
      totalLength: totalLength,
    }
  }

  isServiceAvailableForBatch(service, batch, metrics) {
    if (!this.services[service]) {
      console.log(`Couldn't run ${service}, reason: Unavailable`)
      return false
    }

    const serviceMetrics = metrics[service]
    const limits = this.limits[service]

    if (serviceMetrics && limits) {
      for (const [metricType, metricValues] of Object.entries(serviceMetrics)) {
        for (const [timeFrame, value] of Object.entries(metricValues)) {
          if (value >= limits[metricType][timeFrame]) {
            console.log(`Couldn't run ${service}, reason: metrics reached`)
            return false
          }
        }
      }
    }

    if (service === 'gemini' || service === 'chatgpt') {
      const estimatedTokens = this.estimateTokensForBatch(batch)
      if (estimatedTokens > limits.tokens.input) {
        console.log(`Couldn't run ${service}, reason: input tokens size limit`)
        return false
      }
    }

    return true
  }

  async processBatchWithService(service, batch) {
    return this.services[service].analyzeComments(batch)
  }

  async updateMetrics(service, batch, metrics) {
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

module.exports = { SentimentServiceManger, SENTIMENT_SERVICE_ENUMS }
