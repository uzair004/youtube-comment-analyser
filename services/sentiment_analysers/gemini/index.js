const { EMOTION_ENUMS, emotionsList } = require('../../../constants/emotions')
const { AnalysisResult } = require('../../../comment/analysed_comment_result')
const { GoogleGenerativeAI } = require('@google/generative-ai')

class GeminiService {
  constructor(apiKey) {
    this.genAI = new GoogleGenerativeAI(apiKey)
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
  }

  async analyzeComments(commentsArray) {
    const prompt = this.createPrompt(commentsArray)
    const response = await this.invokeService(prompt)
    return this.parse(response, commentsArray)
  }

  createPrompt(commentsArray) {
    const formattedComments = commentsArray
      .map((comment, index) => `${index}. "${comment}"`)
      .join('\n')

    return `Analyze the sentiment of the following youtube comments and classify them as: ${emotionsList}. Provide a JSON array response with the following structure for each comment:
    [
      {
        "index": <index of the comment in the original array>,
        "emotion": "<one of the predefined emotions>",
        "certainty": "<number from 0 to 1>"
      }
    ] without extra quotes or text, for each comment, corresponding to the original order.
    Comments:
    ${formattedComments}`
  }

  async invokeService(prompt) {
    const result = await this.model.generateContent(prompt)
    const response = result.response
    return response.text()
  }

  parse(data, commentsArray) {
    const responseArray = JSON.parse(data)
    return responseArray.map((response) => {
      return {
        ...new AnalysisResult(
          response.index,
          EMOTION_ENUMS[response.emotion.toUpperCase()],
          parseFloat(response.certainty)
        ),
        comment: commentsArray[response.index],
      }
    })
  }
}

module.exports = { GeminiService }
