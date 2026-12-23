const { z } = require('zod')
const { emotionsList } = require('../../../constants/emotions')

// Each result carries the index of the comment it belongs to, so a skipped or
// reordered answer can never attach an emotion to the wrong comment.
const sentimentBatchSchema = z.object({
  results: z.array(
    z.object({
      index: z.number().int(),
      emotion: z.enum(emotionsList),
      certainty: z.number(),
    })
  ),
})

module.exports = { sentimentBatchSchema }
