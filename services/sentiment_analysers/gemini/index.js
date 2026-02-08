const {
  EMOTION_ENUMS,
  emotionsList,
  EMOTIONS,
} = require('../../../constants/emotions')
const { AnalysisResult } = require('../../../comment/analysed_comment_result')
const { GoogleGenerativeAI, SchemaType } = require('@google/generative-ai')
const { GeminiError, ERROR_CODES } = require('../../../constants/errors')
const { geminiKeyManager } = require('../../../api/config/apiKeys')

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
    // Support both direct key and key manager
    this.staticKey = apiKey
    this.useKeyRotation = geminiKeyManager.hasKeys()

    // Initialize with static key if rotation not available
    if (!this.useKeyRotation && apiKey) {
      this._initClient(apiKey)
    }
  }

  _initClient(apiKey) {
    this.genAI = new GoogleGenerativeAI(apiKey)
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    })
  }

  _getClientWithRotation() {
    if (!this.useKeyRotation) {
      if (!this.model) {
        throw new GeminiError(
          'No Gemini API key configured',
          ERROR_CODES.GEMINI_API_ERROR,
          false
        )
      }
      return this.model
    }

    const keyData = geminiKeyManager.getKey()
    if (!keyData) {
      throw new GeminiError(
        'All Gemini API keys have reached their daily limit. Please try again tomorrow or add more keys.',
        ERROR_CODES.GEMINI_RATE_LIMIT,
        false
      )
    }

    // Create fresh client with current key
    const genAI = new GoogleGenerativeAI(keyData.key)
    return genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    })
  }

  async analyzeComments(commentsArray) {
    const prompt = this.createPrompt(commentsArray)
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
    try {
      // Get model with key rotation support
      const model = this._getClientWithRotation()

      const result = await model.generateContent(prompt)
      const response = result.response
      const text = response.text()

      if (!text || text.trim() === '') {
        throw new GeminiError(
          'Empty response from Gemini',
          ERROR_CODES.GEMINI_API_ERROR,
          true
        )
      }

      // Record successful usage for key rotation tracking
      if (this.useKeyRotation) {
        geminiKeyManager.recordUsage()
      }

      return text
    } catch (error) {
      // Classify and rethrow with context
      if (error instanceof GeminiError) {
        throw error
      }
      if (error.message?.includes('RATE_LIMIT') || error.message?.includes('quota')) {
        throw new GeminiError(
          'Gemini rate limit exceeded. Please try again in a minute.',
          ERROR_CODES.GEMINI_RATE_LIMIT,
          true
        )
      }
      if (error.message?.includes('SAFETY') || error.message?.includes('blocked')) {
        throw new GeminiError(
          'Content could not be analyzed due to safety filters.',
          ERROR_CODES.GEMINI_SAFETY_BLOCK,
          false
        )
      }
      throw new GeminiError(
        `Gemini analysis failed: ${error.message}`,
        ERROR_CODES.GEMINI_API_ERROR,
        true
      )
    }
  }

  parse(data, _commentsArray) {
    let responseArray
    try {
      responseArray = JSON.parse(data)
    } catch (parseError) {
      throw new Error(
        `Failed to parse Gemini response as JSON: ${parseError.message}`
      )
    }

    if (!Array.isArray(responseArray)) {
      throw new Error('Gemini response is not an array')
    }

    return responseArray.map((response, index) => {
      // Validate response structure
      if (!response.emotion || response.certainty === undefined) {
        throw new Error(
          `Invalid response structure at index ${index}: missing emotion or certainty`
        )
      }

      const emotion = EMOTION_ENUMS[response.emotion.toUpperCase()]
      if (!emotion) {
        // Return explicit unknown state with zero certainty - do NOT fake data
        return {
          ...new AnalysisResult('UNKNOWN', 0),
          parseError: `Unknown emotion "${response.emotion}" returned by Gemini. Valid: ${emotionsList.join(', ')}`,
        }
      }

      return {
        ...new AnalysisResult(emotion, parseFloat(response.certainty) || 0),
      }
    })
  }
}

module.exports = { GeminiService }
