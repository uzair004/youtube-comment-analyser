const { generateText, Output } = require('ai')
const { LLMError, ERROR_CODES } = require('../../constants/errors')
const { getRouter } = require('./router')
const { transcriptSchema } = require('./schemas/transcript')
const { llmLogger } = require('../../api/lib/logger')

function createTranscriptPrompt(content, segments, videoDuration) {
  let timestampHints = ''
  if (segments && segments.length > 0) {
    const sampleSegments = segments.filter((_, i) => i % 20 === 0).slice(0, 10)
    timestampHints = `
TIMESTAMP REFERENCES (sample):
${sampleSegments.map((s) => `- ${Math.round(s.start)}s: "${s.text.substring(0, 50)}..."`).join('\n')}`
  }

  return `You are analyzing a YouTube video transcript to extract structured insights.

VIDEO DURATION: ${videoDuration} seconds (${Math.round(videoDuration / 60)} minutes)

TRANSCRIPT:
${content}
${timestampHints}

TASK: Analyze this transcript and extract the following:

1. KEY POINTS (3-7 items)
   - Most important moments, insights, or topics discussed
   - Include approximate timestamps based on position in transcript
   - Focus on valuable content, not filler

2. CREATOR CTAs (all found)
   - Any calls-to-action: subscribe, like, comment, check description, use code, etc.
   - Include the actual phrase used if notable

3. VIEWER TAKEAWAYS (3-5 items)
   - Actionable things viewers should do, learn, or try
   - Practical advice or lessons from the content

4. REFERENCES (all found)
   - People mentioned (names, experts, creators)
   - Products, tools, software, apps
   - Companies, brands, websites
   - Books, courses, resources

5. OVERALL TONE
   - Describe in 2-4 words (e.g., "Educational & Enthusiastic", "Casual & Humorous")
   - Consider: formality, energy level, style

6. TONE SEGMENTS (3-6 segments)
   - How the tone changes throughout the video
   - Use timestamps relative to video duration
   - Example: intro might be casual, tutorial section focused, outro friendly

7. TOPIC SEGMENTS (3-8 segments)
   - Break the video into logical topic sections
   - Like auto-generated chapters
   - Cover the entire video duration

GUIDELINES:
- Use timestamps relative to video duration (0 to ${videoDuration})
- If unsure of exact timestamp, estimate based on position in transcript
- Return empty arrays [] if nothing found for a category
- Be specific and accurate, don't make up content not in transcript
Respond with valid JSON matching the specified schema.`
}

async function analyzeTranscript(transcriptData, videoDuration = 0) {
  const { content, segments } = transcriptData

  // Truncate long transcripts to stay within token limits
  const maxChars = 15000
  const truncatedContent =
    content.length > maxChars ? content.substring(0, maxChars) + '...' : content

  const prompt = createTranscriptPrompt(truncatedContent, segments, videoDuration)
  llmLogger.info('Analyzing transcript...')

  try {
    const router = getRouter()
    const { output } = await generateText({
      model: router.chat(),
      output: Output.object({ schema: transcriptSchema }),
      prompt,
    })

    // output is already Zod-validated -- provide defaults for safety
    return {
      keyPoints: output.keyPoints || [],
      creatorCTAs: output.creatorCTAs || [],
      viewerTakeaways: output.viewerTakeaways || [],
      references: output.references || [],
      overallTone: output.overallTone || 'Unknown',
      toneSegments: output.toneSegments || [],
      topicSegments: output.topicSegments || [],
    }
  } catch (error) {
    if (error.name === 'LLMError') throw error

    if (error.message?.includes('All providers exhausted') || error.constructor?.name === 'AllProvidersExhaustedError') {
      throw new LLMError(
        'All LLM providers are temporarily unavailable. Please try again later.',
        ERROR_CODES.LLM_ALL_PROVIDERS_EXHAUSTED,
        true,
      )
    }

    if (error.name === 'AI_NoObjectGeneratedError' || error.message?.includes('No object generated')) {
      throw new LLMError(
        'Failed to parse transcript analysis response.',
        ERROR_CODES.LLM_PARSE_ERROR,
        true,
      )
    }

    throw new LLMError(
      `Transcript analysis failed: ${error.message}`,
      ERROR_CODES.LLM_API_ERROR,
      true,
    )
  }
}

module.exports = { analyzeTranscript, createTranscriptPrompt }
