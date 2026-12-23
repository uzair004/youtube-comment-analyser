const test = require('node:test')
const assert = require('node:assert/strict')

process.env.LOG_LEVEL = 'silent'
process.env.DATABASE_URL ??= 'postgresql://unused:unused@localhost:1/unused'

const { alignResults } = require('../services/llm/sentiment')
const { generateStructured } = require('../services/llm/router')
const { parseCaptions } = require('../services/scrapers/transcript')
const { InnerTubeCommentService } = require('../services/scrapers/innertube/comments')
const {
  YouTubeCommentAnalyzer,
  isStoredResultEnough,
  resolveCommentLimit,
} = require('../index')
const { emotionSimilarity } = require('../db')
const { SentimentServiceManager } = require('../service_managers/sentiment_manager')

test('a skipped or shuffled answer never labels the wrong comment', () => {
  const aligned = alignResults(
    [
      { index: 2, emotion: 'ANGER', certainty: 0.9 },
      { index: 0, emotion: 'LOVE', certainty: 7 },
      { index: 99, emotion: 'SPAM', certainty: 1 },
    ],
    3
  )
  assert.deepEqual(aligned.map((r) => r.emotion), ['LOVE', 'UNKNOWN', 'ANGER'])
  assert.equal(aligned[0].certainty, 1)
})

test('a failing or unusable provider falls through to the next', async () => {
  const provider = (id) => ({ id, modelId: id, model: () => id })
  const asked = []
  const output = await generateStructured({
    providers: ['down', 'nonsense', 'good'].map(provider),
    check: (o) => {
      if (!o.ok) throw new Error('unusable')
    },
    generate: async ({ model }) => {
      asked.push(model)
      if (model === 'down') throw new Error('429')
      return { output: { ok: model === 'good' } }
    },
  })
  assert.deepEqual(asked, ['down', 'nonsense', 'good'])
  assert.equal(output.ok, true)
})

test('having no key is reported as such, not as an outage', async () => {
  await assert.rejects(generateStructured({ providers: [] }), { code: 'LLM_NOT_CONFIGURED' })
})

test('YouTube display counts become numbers', () => {
  const toNumber = InnerTubeCommentService.prototype.convertToNumber
  const cases = { '1,204': 1204, '3.4K': 3400, '4.8M': 4800000, 76: 76, '': 0 }
  for (const [text, n] of Object.entries(cases)) assert.equal(toNumber(text), n)
  assert.equal(toNumber(undefined), 0)
})

test('every common link shape resolves to the video ID', () => {
  const analyzer = new YouTubeCommentAnalyzer()
  for (const link of [
    'https://www.youtube.com/watch?v=aircAruvnKk&t=30s',
    'https://youtu.be/aircAruvnKk?si=abc',
    'https://www.youtube.com/shorts/aircAruvnKk',
    'aircAruvnKk',
  ]) {
    assert.equal(analyzer.extractVideoId(link), 'aircAruvnKk')
  }
  assert.throws(() => analyzer.extractVideoId('https://example.com'))
})

test('caption events become clean timed text', () => {
  const segments = parseCaptions({
    events: [
      { tStartMs: 1500, dDurationMs: 2000, segs: [{ utf8: 'hello\n' }, { utf8: 'there' }] },
      { tStartMs: 4000, segs: [{ utf8: '\n' }] },
      { tStartMs: 5000 },
    ],
  })
  assert.deepEqual(segments, [{ text: 'hello there', start: 1.5, duration: 2 }])
})

test('similar comment sections score higher than opposite ones', () => {
  const angry = { ANGER: 0.6, FUNNY: 0.4 }
  assert.ok(emotionSimilarity(angry, { ANGER: 0.5, FUNNY: 0.3 }) > 0.95)
  assert.equal(emotionSimilarity(angry, { LOVE: 1 }), 0)
})

test('the comment limit is adjustable, and asking for more re-reads the video', () => {
  const env = { COMMENTS_DEFAULT: '300', COMMENTS_MAX: '5000' }
  assert.equal(resolveCommentLimit(undefined, env), 300)
  assert.equal(resolveCommentLimit(2500, env), 2500)
  assert.equal(resolveCommentLimit(99999, env), 5000)

  const stored = { comments: [{}], commentLimit: 200, totalComments: 200 }
  assert.equal(isStoredResultEnough(stored, 100), true)
  assert.equal(isStoredResultEnough(stored, 500), false)
  // The video simply had no more comments, so reading again is pointless
  assert.equal(isStoredResultEnough({ ...stored, totalComments: 40 }, 500), true)
})

test('batches finishing out of order still return in comment order', async () => {
  const manager = new SentimentServiceManager({
    analyzeBatch: async (batch) => {
      await new Promise((resolve) => setTimeout(resolve, 20 - batch[0]))
      return batch
    },
  })
  const comments = Array.from({ length: 17 }, (_, i) => i)
  const { batches } = await manager.analyzeComments(comments, { batchSize: 3 })
  assert.deepEqual(batches.flatMap((b) => b.comments), comments)
})
