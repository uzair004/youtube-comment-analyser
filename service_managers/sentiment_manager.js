const {
  ChatGPTService,
  HuggingFaceService,
  GeminiService,
} = require('../services/sentiment_analysers')
// const { DynamoDBMetricsStore } = require('./dynamoDBMetricsStore')

class SentimentServiceManger {
  constructor(config) {
    this.services = {
      huggingFace: new HuggingFaceService(config.huggingFaceApiKey),
      gemini: new GeminiService(config.geminiApiKey),
      chatgpt: new ChatGPTService(config.chatgptApiKey),
    }

    // this.metricsStore = new DynamoDBMetricsStore(config.dynamoDBConfig)

    this.limits = {
      huggingFace: { requests: { minute: 60, day: 1000, month: 30000 } },
      gemini: {
        requests: { minute: 15, day: 1500 },
        tokens: { minute: 1000000, input: 1000000, output: 8192 },
      },
      chatgpt: { tokens: { minute: 90000, day: 3000000, month: 90000000 } },
    }
  }

  async analyzeComments(comments, options = {}) {
    const batchSize = this.determineBatchSize(options)
    const results = []

    for (let i = 0; i < comments.length; i += batchSize) {
      const batch = comments.slice(i, i + batchSize)
      const service = await this.selectServiceForBatch(batch, options)
      const batchResults = await this.processBatchWithService(service, batch)
      results.push(...batchResults)
      // await this.updateMetrics(service, batch)
    }

    return results
  }

  determineBatchSize(options) {
    return options.batchSize || 50
  }

  async selectServiceForBatch(batch, options) {
    // const metrics = await this.metricsStore.getMetrics()
    const metrics = {}

    if (
      options.preferredService &&
      (await this.isServiceAvailableForBatch(
        options.preferredService,
        batch,
        metrics
      ))
    ) {
      return options.preferredService
    }

    const batchCharacteristics = this.analyzeBatchCharacteristics(batch)

    if (
      batchCharacteristics.allTopLevel &&
      (await this.isServiceAvailableForBatch('chatgpt', batch, metrics))
    ) {
      return 'chatgpt'
    }

    if (
      batchCharacteristics.averageLength > 500 &&
      (await this.isServiceAvailableForBatch('gemini', batch, metrics))
    ) {
      return 'gemini'
    }

    return 'huggingFace' // Default to HuggingFace if no other conditions are met
  }

  analyzeBatchCharacteristics(batch) {
    const totalLength = batch.reduce(
      (sum, comment) => sum + comment.text.length,
      0
    )
    return {
      averageLength: totalLength / batch.length,
      allTopLevel: batch.every((comment) => comment.isTopLevel),
      totalLength: totalLength,
    }
  }

  async isServiceAvailableForBatch(service, batch, metrics) {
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

  async updateMetrics(service, batch) {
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

    // await this.metricsStore.updateMetrics(service, metricsUpdate)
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
