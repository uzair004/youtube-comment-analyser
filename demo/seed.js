/** Fill an empty database with the demo library. Safe to run twice. */
const library = require('./library')
const { answers } = require('./answers.json')
const db = require('../db')

const HANDLES = ['quiet', 'late', 'paper', 'north', 'tiny', 'slow', 'copper', 'odd']
const NOUNS = ['otter', 'kettle', 'lantern', 'ferry', 'pigeon', 'marble', 'teapot', 'comet']

async function seed() {
  // Last in is newest, so go backwards to put the first entries on top
  for (const [v, item] of [...library.entries()].reverse()) {
    const comments = item.comments.map(([, text, likes], i) => ({
      comment_id: `${item.id}-${i}`,
      text,
      like_count: likes,
      author_details: {
        id: `demo-author-${v}-${i}`,
        name: `@${HANDLES[(i * 3 + v) % 8]}_${NOUNS[(i + v * 5) % 8]}_${v}${i}`,
      },
      ...answers[item.id][i],
    }))

    const counts = {}
    for (const c of comments) counts[c.emotion] = (counts[c.emotion] || 0) + 1
    const scores = Object.fromEntries(
      Object.entries(counts).map(([emotion, n]) => [emotion, n / comments.length])
    )
    const [dominant] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]

    const video = await db.createVideo({
      youtubeId: item.id,
      title: item.title,
      description: 'A made-up video from the demo library.',
      thumbnailUrl: `/demo/${item.id}.webp`,
      duration: item.duration,
      viewCount: item.views,
      likeCount: item.likes,
      totalComments: comments.length,
      channelId: `demo-channel-${v}`,
      channelName: item.channel,
    })
    await db.saveComments(video.id, comments)
    await db.updateEmotionScores(video.id, scores, dominant)

    if (item.insights) {
      const content = item.insights.keyPoints.map((k) => k.text).join(' ')
      await db.saveTranscript(video.id, { language: 'en', content, segments: [] })
      await db.saveTranscriptInsights(video.id, item.insights)
    }
  }
  return library.length
}

module.exports = { seed }

if (require.main === module) {
  require('dotenv').config({ quiet: true })
  seed()
    .then((n) => console.log(`Seeded ${n} demo videos`))
    .finally(() => db.disconnect())
}
