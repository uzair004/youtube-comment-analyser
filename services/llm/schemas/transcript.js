const { z } = require('zod')

const transcriptSchema = z.object({
  keyPoints: z.array(z.object({
    text: z.string(),
    timestamp: z.number(),
  })),
  creatorCTAs: z.array(z.string()),
  viewerTakeaways: z.array(z.string()),
  references: z.array(z.string()),
  overallTone: z.string(),
  toneSegments: z.array(z.object({
    start: z.number(),
    end: z.number(),
    tone: z.string(),
  })),
  topicSegments: z.array(z.object({
    start: z.number(),
    end: z.number(),
    topic: z.string(),
  })),
})

module.exports = { transcriptSchema }
