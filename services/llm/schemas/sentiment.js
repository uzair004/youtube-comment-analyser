const { z } = require('zod')
const { emotionsList } = require('../../../constants/emotions')

const sentimentResultSchema = z.object({
  emotion: z.enum(emotionsList),
  certainty: z.number().min(0).max(1),
})

const sentimentBatchSchema = z.array(sentimentResultSchema)

module.exports = { sentimentResultSchema, sentimentBatchSchema }
