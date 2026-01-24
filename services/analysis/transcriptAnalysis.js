const { GoogleGenerativeAI, SchemaType } = require('@google/generative-ai')

// Schema for transcript analysis response
const schema = {
  description: 'Transcript analysis results',
  type: SchemaType.OBJECT,
  properties: {
    keyPoints: {
      type: SchemaType.ARRAY,
      description: 'Important moments and main topics from the video',
      items: {
        type: SchemaType.OBJECT,
        properties: {
          text: {
            type: SchemaType.STRING,
            description: 'The key point or important moment',
          },
          timestamp: {
            type: SchemaType.NUMBER,
            description: 'Approximate timestamp in seconds (0 if unknown)',
          },
        },
        required: ['text', 'timestamp'],
      },
    },
    creatorCTAs: {
      type: SchemaType.ARRAY,
      description: 'Creator calls-to-action (subscribe, like, check link, etc.)',
      items: { type: SchemaType.STRING },
    },
    viewerTakeaways: {
      type: SchemaType.ARRAY,
      description: 'Actionable items for viewers based on content',
      items: { type: SchemaType.STRING },
    },
    references: {
      type: SchemaType.ARRAY,
      description: 'People, products, tools, websites mentioned',
      items: { type: SchemaType.STRING },
    },
    overallTone: {
      type: SchemaType.STRING,
      description: 'Overall tone of the video (e.g., "Educational & Enthusiastic")',
    },
    toneSegments: {
      type: SchemaType.ARRAY,
      description: 'Tone changes throughout the video',
      items: {
        type: SchemaType.OBJECT,
        properties: {
          start: {
            type: SchemaType.NUMBER,
            description: 'Start timestamp in seconds',
          },
          end: {
            type: SchemaType.NUMBER,
            description: 'End timestamp in seconds',
          },
          tone: {
            type: SchemaType.STRING,
            description: 'Tone description for this segment',
          },
        },
        required: ['start', 'end', 'tone'],
      },
    },
    topicSegments: {
      type: SchemaType.ARRAY,
      description: 'Topic flow throughout the video',
      items: {
        type: SchemaType.OBJECT,
        properties: {
          start: {
            type: SchemaType.NUMBER,
            description: 'Start timestamp in seconds',
          },
          end: {
            type: SchemaType.NUMBER,
            description: 'End timestamp in seconds',
          },
          topic: {
            type: SchemaType.STRING,
            description: 'Topic title for this segment',
          },
        },
        required: ['start', 'end', 'topic'],
      },
    },
  },
  required: [
    'keyPoints',
    'creatorCTAs',
    'viewerTakeaways',
    'references',
    'overallTone',
    'toneSegments',
    'topicSegments',
  ],
}

class TranscriptAnalysisService {
  constructor(apiKey) {
    this.genAI = new GoogleGenerativeAI(apiKey)
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    })
  }

  /**
   * Analyze a video transcript
   * @param {Object} transcriptData - Transcript with content and segments
   * @param {number} videoDuration - Video duration in seconds
   * @returns {Object} Analysis results
   */
  async analyzeTranscript(transcriptData, videoDuration = 0) {
    const { content, segments } = transcriptData

    // If transcript is very long, we may need to chunk it
    // For now, we'll truncate to ~15000 chars to stay within token limits
    const maxChars = 15000
    const truncatedContent =
      content.length > maxChars ? content.substring(0, maxChars) + '...' : content

    const prompt = this.createPrompt(truncatedContent, segments, videoDuration)
    console.log('Analyzing transcript...')

    const response = await this.invokeService(prompt)
    return this.parse(response)
  }

  createPrompt(content, segments, videoDuration) {
    // Build timestamp hints from segments if available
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
- Be specific and accurate, don't make up content not in transcript`
  }

  async invokeService(prompt) {
    const result = await this.model.generateContent(prompt)
    const response = result.response
    return response.text()
  }

  parse(data) {
    try {
      const parsed = JSON.parse(data)

      // Validate and provide defaults
      return {
        keyPoints: parsed.keyPoints || [],
        creatorCTAs: parsed.creatorCTAs || [],
        viewerTakeaways: parsed.viewerTakeaways || [],
        references: parsed.references || [],
        overallTone: parsed.overallTone || 'Unknown',
        toneSegments: parsed.toneSegments || [],
        topicSegments: parsed.topicSegments || [],
      }
    } catch (error) {
      console.error('Failed to parse transcript analysis response:', error)
      throw new Error('Failed to parse transcript analysis response')
    }
  }
}

// Factory function to create service instance
function createTranscriptAnalysisService() {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is required')
  }
  return new TranscriptAnalysisService(apiKey)
}

module.exports = {
  TranscriptAnalysisService,
  createTranscriptAnalysisService,
}
