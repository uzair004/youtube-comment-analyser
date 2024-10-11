const { getComments } = require('./services/scrapers/innertube/index')
const { writeFile } = require('fs/promises')

async function main() {
  const comments = await getComments()

  const commentsString = JSON.stringify(comments, null, 2)

  await writeFile('./sample_inputs/yt_comments.json', commentsString)

  const modelInputComments = prepareModelInput(comments)

  const modelInputString = JSON.stringify(modelInputComments, null, 2)

  await writeFile('./sample_inputs/model_inputs.json', modelInputString)
}

function prepareModelInput(comments) {
  // only keep text
  return comments.map((comment) => comment.text)
}

main()
