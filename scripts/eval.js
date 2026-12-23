/**
 * How often does the model agree with the label each demo comment was written
 * to have? Runs the real prompt against the real provider.
 *
 *   npm run eval            print the score
 *   npm run eval -- --save  also store the answers used by the demo
 */
require('dotenv').config({ quiet: true })
const fs = require('fs')
const path = require('path')
const library = require('../demo/library')
const { SentimentServiceManager } = require('../service_managers/sentiment_manager')
const { getStatus } = require('../services/llm/router')

async function main() {
  // Same batch size as a real analysis, to stay inside free-tier limits
  const texts = library.flatMap((v) => v.comments.map(([, text]) => text))
  const { batches } = await new SentimentServiceManager().analyzeComments(texts, {
    batchSize: 50,
  })
  const results = batches.flatMap((b) => b.comments)
  const answers = {}
  for (const video of library) {
    answers[video.id] = results.splice(0, video.comments.length)
  }

  let right = 0
  let total = 0
  const misses = []
  for (const video of library) {
    video.comments.forEach(([intended, text], i) => {
      total++
      const got = answers[video.id][i].emotion
      if (got === intended) right++
      else misses.push(`  ${intended} -> ${got}  "${text.slice(0, 70)}"`)
    })
  }

  console.log(`\nModel: ${getStatus()[0].provider}/${getStatus()[0].model}`)
  console.log(`Agreement: ${right}/${total} (${((right / total) * 100).toFixed(1)}%)`)
  if (misses.length) console.log(`Disagreements:\n${misses.join('\n')}`)

  if (process.argv.includes('--save')) {
    const file = path.join(__dirname, '../demo/answers.json')
    fs.writeFileSync(file, JSON.stringify({ model: getStatus()[0].model, answers }, null, 1) + '\n')
    console.log(`Saved ${path.relative(process.cwd(), file)}`)
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
