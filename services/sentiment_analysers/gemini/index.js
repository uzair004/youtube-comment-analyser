const {
  EMOTION_ENUMS,
  emotionsList,
  EMOTIONS,
} = require('../../../constants/emotions')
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
        enum: emotionsList,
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

// Build emotion descriptions for the prompt
const emotionDescriptions = Object.values(EMOTIONS)
  .map((e) => `- ${e.id}: ${e.description}`)
  .join('\n')

class GeminiService {
  constructor(apiKey) {
    this.genAI = new GoogleGenerativeAI(apiKey)
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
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
    const commentsText = commentsArray
      .map((text, index) => `[${index}] "${text}"`)
      .join('\n')

    return `You are analyzing YouTube comments to classify their emotional tone.

EMOTION CATEGORIES:
${emotionDescriptions}

TASK: Analyze each comment and assign the most appropriate emotion category.

GUIDELINES:
- Choose the DOMINANT emotion if multiple are present
- FUNNY: Use for jokes, memes, humor, "lol", "lmao", comedic responses
- LOVE: Use for praise, appreciation, "great video", "love this", thanks
- EDUCATIONAL: Use for informative additions, explanations, facts shared
- INSPIRING: Use for motivational, uplifting, "this changed my life"
- QUESTIONS: Use for any comment asking for info, clarification
- SUGGESTIONS: Use for feature requests, video ideas, improvements
- SPAM: Use for promotions, self-promo links, unrelated content
- Use core emotions (JOY, ANGER, SADNESS, FEAR, SURPRISE) for strong emotional reactions

COMMENTS TO ANALYZE:
${commentsText}

Return one result per comment in the same order. Be accurate - don't guess randomly.`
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
