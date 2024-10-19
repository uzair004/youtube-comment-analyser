const { EMOTION_ENUMS, emotionsList } = require('../../../constants/emotions')
const { AnalysisResult } = require('../../../comment/analysed_comment_result')

class HuggingFaceService {
  constructor(apiKey) {
    this.apiKey = apiKey
    this.apiUrl =
      'https://api-inference.huggingface.co/models/facebook/bart-large-mnli'
    this.batchSize = 50 // Adjust based on API limits and performance
  }

  async analyzeComments(commentsArray) {
    const batches = this.createBatches(commentsArray)
    const results = []
    for (const batch of batches) {
      const batchResults = await this.processBatch(batch)
      results.push(...batchResults)
    }
    return results
  }

  createBatches(commentsArray) {
    const batches = []
    for (let i = 0; i < commentsArray.length; i += this.batchSize) {
      batches.push(commentsArray.slice(i, i + this.batchSize))
    }
    return batches
  }

  async processBatch(commentsBatch) {
    const payload = {
      inputs: commentsBatch,
      // TODO: update to top 10 emotions later
      parameters: {
        candidate_labels: [
          'PROMOTION',
          'SPAM',
          'GRATITUDE',
          'SUGGESTIONS',
          'TROLL',
          'QUESTIONS',
        ],
      },
    }

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        console.log('response: ', response)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return this.parseBatchResponse(data, commentsBatch)
    } catch (error) {
      console.error('Error processing batch:', error)
      throw error
    }
  }

  parseBatchResponse(data /*commentsBatch*/) {
    return data.map((result, index) => {
      const topEmotion = result.labels[0]
      const certainty = +result.scores[0].toFixed(1)
      return {
        ...new AnalysisResult(
          // index,
          EMOTION_ENUMS[topEmotion.toUpperCase()],
          certainty
        ),
        // comment: commentsBatch[index],
      }
    })
  }
}

module.exports = { HuggingFaceService }
