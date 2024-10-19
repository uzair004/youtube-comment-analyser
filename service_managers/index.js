const {
  SentimentServiceManger,
  SENTIMENT_SERVICE_ENUMS,
} = require('./sentiment_manager')

// const { DynamoDBMetricsStore } = require('./dynamoDBMetricsStore')

const sentimentServiceManager = new SentimentServiceManger({
  huggingFaceApiKey: process.env.HUGGING_FACE_API_KEY,
  geminiApiKey: process.env.GEMINI_API_KEY,
  chatgptApiKey: process.env.OPEN_AI_API_KEY,
})

// testing ----------------

const options = {
  batchSize: 50,
  preferredService: SENTIMENT_SERVICE_ENUMS.GEMINI,
}

const { readFile } = require('fs/promises')
;(async () => {
  const comments = JSON.parse(
    await readFile('services/sentiment_analysers/model_inputs.json')
  )
  const firstXComments = []
  firstXComments.push(comments[0])
  firstXComments.push(comments[1])
  firstXComments.push(comments[2])

  // const metricsStore = new DynamoDBMetricsStore(config.dynamoDBConfig)

  // const metrics = await metricsStore.getMetrics()

  const metrics = {
    huggingFace: { requests: { minute: 0, day: 25, month: 50 } },
    gemini: {
      requests: { minute: 15, day: 25 },
      tokens: { minute: 10000, input: 10000, output: 100 },
    },
    chatgpt: { tokens: { minute: 9000, day: 30000, month: 90000 } },
  }

  const response = await sentimentServiceManager.analyzeComments(
    firstXComments,
    options,
    metrics
  )

  // await metricsStore.updateMetrics(updatedMetrics)

  console.log(`response.analyzedComments: `, response.analyzedComments)
  console.log(`response.updatedMetrics: `, response.updatedMetrics)

  // take analysed comments and add its data (emotion, certainity)
  // into original comments list using index
})()
