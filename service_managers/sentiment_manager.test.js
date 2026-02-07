const {
  SentimentServiceManager,
  SENTIMENT_SERVICE_ENUMS,
} = require('./sentiment_manager')

// const { DynamoDBMetricsStore } = require('./dynamoDBMetricsStore')

const sentimentServiceManager = new SentimentServiceManager({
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
async function test() {
  const scrappedComments = JSON.parse(
    await readFile('sample_inputs/yt_comments.json')
  )

  const firstXComments = []
  firstXComments.push(scrappedComments[0].text)
  firstXComments.push(scrappedComments[1].text)
  firstXComments.push(scrappedComments[2].text)

  // const metricsStore = new DynamoDBMetricsStore(config.dynamoDBConfig)

  // const metrics = await metricsStore.getMetrics()

  const metrics = {
    huggingFace: { requests: { minute: 0, day: 25, month: 50 } },
    gemini: {
      requests: { minute: 5, day: 25 },
      tokens: { minute: 10000, input: 10000, output: 100 },
    },
    chatgpt: { tokens: { minute: 9000, day: 30000, month: 90000 } },
  }

  const response = await sentimentServiceManager.analyzeComments(
    firstXComments,
    options,
    metrics
  )
  // console.log(`response.updatedMetrics: `, response.updatedMetrics)

  // await metricsStore.updateMetrics(updatedMetrics)

  let counter = 0
  response.batches.map((batch) => {
    // compare no. of recieved batches with no. created batches to find missing batch

    console.log('service: ', batch.service)

    if (batch.originalBatchLength !== batch.processedBatchLength) {
      console.warn(
        `===> Unmatched Batch Size ===> originalBatchLength: ${batch.originalBatchLength}, processedBatchLength: ${batch.processedBatchLength}`
      )
    }

    batch.comments.map((commentRes) => {
      scrappedComments[counter]['emotion'] = commentRes.emotion
      scrappedComments[counter]['certainty'] = commentRes.certainty

      console.log(`scrappedComments[${counter}]`, scrappedComments[counter])

      counter++
    })
  })
}

test().catch(console.error)
