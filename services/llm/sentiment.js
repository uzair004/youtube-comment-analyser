const { generateText, Output } = require('ai')
const { EMOTIONS, emotionsList, EMOTION_ENUMS } = require('../../constants/emotions')
const { AnalysisResult } = require('../../comment/analysed_comment_result')
const { LLMError, ERROR_CODES } = require('../../constants/errors')
const { getRouter } = require('./router')
const { sentimentBatchSchema } = require('./schemas/sentiment')

// Build emotion descriptions for prompt (same as current gemini/index.js)
const emotionDescriptions = Object.values(EMOTIONS)
  .map((e) => `- ${e.id}: ${e.description}`)
  .join('\n')

function createSentimentPrompt(commentsArray) {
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

Return one result per comment in the same order. Be accurate - don't guess randomly.
Respond with valid JSON matching the specified schema.`
}

async function analyzeSentimentBatch(commentsArray) {
  const router = getRouter()
  const prompt = createSentimentPrompt(commentsArray)

  try {
    const { output } = await generateText({
      model: router.chat(),
      output: Output.object({ schema: sentimentBatchSchema }),
      prompt,
    })

    // output is already Zod-validated -- no JSON.parse needed
    return parseSentimentOutput(output, commentsArray)
  } catch (error) {
    if (error.name === 'LLMError') throw error

    // Check for AllProvidersExhaustedError from pennyllm
    if (error.message?.includes('All providers exhausted') || error.constructor?.name === 'AllProvidersExhaustedError') {
      throw new LLMError(
        'All LLM providers are temporarily unavailable. Please try again later.',
        ERROR_CODES.LLM_ALL_PROVIDERS_EXHAUSTED,
        true,
      )
    }

    // NoObjectGeneratedError from AI SDK -- schema validation failed
    if (error.name === 'AI_NoObjectGeneratedError' || error.message?.includes('No object generated')) {
      throw new LLMError(
        'Failed to parse LLM response into expected format.',
        ERROR_CODES.LLM_PARSE_ERROR,
        true,
      )
    }

    throw new LLMError(
      `Sentiment analysis failed: ${error.message}`,
      ERROR_CODES.LLM_API_ERROR,
      true,
    )
  }
}

function parseSentimentOutput(output, _commentsArray) {
  if (!Array.isArray(output)) {
    throw new LLMError('LLM response is not an array', ERROR_CODES.LLM_PARSE_ERROR, true)
  }

  return output.map((response, index) => {
    const emotion = EMOTION_ENUMS[response.emotion?.toUpperCase()]
    if (!emotion) {
      return {
        ...new AnalysisResult('UNKNOWN', 0),
        parseError: `Unknown emotion "${response.emotion}" returned by LLM. Valid: ${emotionsList.join(', ')}`,
      }
    }

    return {
      ...new AnalysisResult(emotion, parseFloat(response.certainty) || 0),
    }
  })
}

module.exports = { analyzeSentimentBatch, createSentimentPrompt }
