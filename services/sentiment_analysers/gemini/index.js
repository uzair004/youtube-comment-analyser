const { EMOTION_ENUMS, emotionsList } = require('../../../constants/emotions')
const { AnalysisResult } = require('../../../comment/analysed_comment_result')
const { GoogleGenerativeAI, SchemaType } = require('@google/generative-ai')

const schema = {
  description: 'List of Comment Analysis Result',
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      emotion: {
        type: SchemaType.STRING,
        description: 'One of emotion from predefined provided emotions',
        nullable: false,
      },
      certainty: {
        type: SchemaType.NUMBER,
        description:
          'Number between 0 & 1 showing confidence of emotion detection',
        nullable: false,
      },
    },
    required: ['emotion', 'certainty'],
  },
}

class GeminiService {
  constructor(apiKey) {
    this.genAI = new GoogleGenerativeAI(apiKey)
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    })
  }

  async analyzeComments(commentsArray) {
    const prompt = this.createPrompt(commentsArray)
    console.log(`prompt: `, prompt)
    const response = await this.invokeService(prompt)
    return this.parse(response, commentsArray)
  }

  createPrompt(commentsArray) {
    return `Analyze the sentiment of the following youtube comments and classify them as one of: ${emotionsList}, Comments: ${commentsArray.map((text, index) => `"comment no ${index}:${text}"`)}, Note: Don't assign random emotion to comment, do proper sentiment analysis`
  }

  async invokeService(prompt) {
    const result = await this.model.generateContent(prompt)
    const response = result.response
    console.log('response: ', response)
    return response.text()
  }

  parse(data /*commentsArray*/) {
    const responseArray = JSON.parse(data)
    return responseArray.map((response) => {
      return {
        ...new AnalysisResult(
          // response.index,
          EMOTION_ENUMS[response.emotion.toUpperCase()],
          parseFloat(response.certainty)
        ),
        // comment: commentsArray[response.index],
      }
    })
  }
}

module.exports = { GeminiService }
