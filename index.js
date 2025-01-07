// Limitations & Constraints -----

// ----- Dynamodb ---
// if each comment is 10k characters long then each comment object will be around 11-12kb max
// as a result we can only store around 28-30 comments in dynamodb (40-50kb for other meta data reserved)
// ----------2

// gemini output tokens for one comment: ~
// hugging face 1024 total tokens limit(input+output)

// ----------

const { CommentServiceManager } = require('./service_managers/scraper_manager')

const {
  SentimentServiceManger,
  SENTIMENT_SERVICE_ENUMS,
} = require('./service_managers/sentiment_manager')

const { writeFile } = require('fs/promises')

async function handler() {
  // get around 50 comments of a video
  // perform its sentiment analysis in one go using gemini
  // store the data

  try {
    const videoUrl = 'https://www.youtube.com/watch?v=zvbTDUSz8Cc'
    const commentManager = new CommentServiceManager({
      MAX_COMMENTS_LIMIT: 10,
      MAX_BATCHES_LIMIT: 4,
      MAX_COMMENT_LENGTH: 5000,
    })

    let allComments = []

    // Initial fetch
    let comments = await commentManager.getComments('innerTube', videoUrl, {
      sortOrder: 'TOP_COMMENTS',
    })
    allComments = allComments.concat(commentManager.filterComments(comments))

    console.log(
      `- Comments in this batch: ${commentManager.getCurrentCommentsCount()}`
    )
    console.log(
      `- Total comments count: ${commentManager.getTotalAvailCommentsCount()}`
    )
    console.log(
      `- Total comments so far: ${commentManager.getTotalCommentsFetched()}`
    )

    console.log(
      'commentManager.hasMoreComments(): ',
      commentManager.hasMoreComments()
    )

    console.log(
      'commentManager.shouldFetchNext(): ',
      commentManager.shouldFetchNext()
    )

    // Fetch subsequent batches if available
    while (
      commentManager.hasMoreComments() &&
      commentManager.shouldFetchNext()
    ) {
      comments = await commentManager.getNextComments()

      if (!comments) {
        break
      } else {
        allComments = allComments.concat(
          commentManager.filterComments(comments)
        )

        console.log(
          `- Comments in this batch: ${commentManager.getCurrentCommentsCount()}`
        )
        console.log(
          `- Total comments count: ${commentManager.getTotalAvailCommentsCount()}`
        )
        console.log(
          `- Total comments so far: ${commentManager.getTotalCommentsFetched()}`
        )
      }

      console.log(
        `Total batches fetched: ${commentManager.getTotalBatchesFetched()}`
      )

      console.log(`Total comments: ${allComments.length}`)
    }

    // call sentiment manager to process comments

    const sentimentServiceManager = new SentimentServiceManger({
      huggingFaceApiKey: process.env.HUGGING_FACE_API_KEY,
      geminiApiKey: process.env.GEMINI_API_KEY,
    })

    const options = {
      batchSize: 60,
      preferredService: SENTIMENT_SERVICE_ENUMS.GEMINI,
    }

    // fetch metrics from store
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

    allComments = allComments.slice(0, 4)

    const textOnlyComments = allComments.map((comment) => comment.text)

    const response = await sentimentServiceManager.analyzeComments(
      textOnlyComments.slice(0, 4),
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
        allComments[counter]['emotion'] = commentRes.emotion
        allComments[counter]['certainty'] = commentRes.certainty

        counter++
      })
    })

    // create a video record to be inserted in db
    // general video info
    // list of comments as field
    // each comment should adhere to its domain entity fields

    

    // const commentsStr = JSON.stringify(allComments)
    // await writeFile('final_comments.json', commentsStr)
  } catch (err) {
    console.error('Error:', err)
  }
}

handler().catch(console.error)
