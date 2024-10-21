const { getComments, getVideoInfo } = require('./innertube')

module.exports = { getComments, getVideoInfo }

// ---testing

const { writeFile } = require('fs/promises')

async function main() {
  const videoUrl = 'https://www.youtube.com/watch?v=zvbTDUSz8Cc' // Replace with actual video URL
  let comments = await getComments(videoUrl)

  let allParsedComments = []
  let batchCount = 0
  const MAX_BATCHES = 10 // Adjust as needed

  while (comments && batchCount < MAX_BATCHES) {
    const { header, contents, has_continuation } = comments
    const { comments_count } = header

    const parsed_comments = parseThreadList(contents)
    allParsedComments = allParsedComments.concat(parsed_comments)

    console.log(`Batch ${batchCount + 1}:`)
    console.log(`- Parsed comments in this batch: ${parsed_comments.length}`)
    console.log(`- Total comments count: ${comments_count.text}`)
    console.log(`- Total parsed comments so far: ${allParsedComments.length}`)
    console.log(`- Has continuation: ${has_continuation}`)

    // Decide whether to fetch the next batch
    if (
      has_continuation &&
      (await shouldFetchNextBatch(allParsedComments, comments_count))
    ) {
      try {
        comments = await comments.getContinuation()
        batchCount++
      } catch (error) {
        console.error('Error fetching next batch:', error)
        break
      }
    } else {
      break
    }
  }

  console.log(`Total batches fetched: ${batchCount + 1}`)
  console.log(`Total parsed comments: ${allParsedComments.length}`)

  // Uncomment these lines if you want to write the results to files
  // const commentsString = JSON.stringify(allParsedComments, null, 2);
  // await writeFile('sample_inputs/yt_comments_1.json', commentsString);
  // const modelInputComments = prepareModelInput(allParsedComments);
  // const modelInputString = JSON.stringify(modelInputComments, null, 2);
  // await writeFile('sample_inputs/model_inputs.json', modelInputString);
}

function prepareModelInput(comments) {
  // only keep text
  return comments.map((comment) => comment.text)
}

main()

// --- functions

// Helper function to decide whether to fetch the next batch
async function shouldFetchNextBatch(currentComments, totalCommentsCount) {
  const totalCommentsCountNum = convertToNumber(totalCommentsCount.text)

  const totalCount = parseInt(totalCommentsCountNum, 10)

  // Example condition: fetch until we have at least 25% of total comments or hit 1000 comments
  return currentComments.length < Math.min(totalCount / 4, 100)
}

function parseThreadList(threadList) {
  if (threadList) {
    const comments = Array.isArray(threadList) ? threadList : [...threadList]
    return comments.map((commentThread) => parseThread(commentThread))
  } else {
    throw new Error('No Comments Extracted')
  }
}

function parseThread(commentThread) {
  const {
    comment,
    /* comment_replies_data, replies,*/ has_replies,
    is_moderated_elq_comment,
  } = commentThread

  const {
    comment_id,
    is_pinned,
    content,
    author_is_channel_owner,
    like_count,
    reply_count,
    is_member,
    author,
  } = comment

  const { text } = content

  const author_details = {
    id: author.id,
    name: author.name,
    is_verified: author.is_verified,
    url: author.url,
    thumbnail: author.thumbnails[0],
  }

  // if(has_replies) {
  //     const parsedReplies = parseReplies(replies)
  // }

  return {
    comment_id,
    has_replies,
    is_moderated_elq_comment,
    is_pinned,
    like_count: +like_count,
    reply_count: +reply_count,
    is_member,
    author_details,
    text,
    author_is_channel_owner,
  }
}

function convertToNumber(str) {
  const units = {
    K: 1000,
    M: 1000000,
    B: 1000000000,
  }

  // Use a regular expression to separate the number and the unit
  const regex = /^([\d.]+)([KMB]?)$/i
  const match = str.match(regex)

  if (match) {
    const number = parseFloat(match[1]) // Extract the numeric part
    const unit = match[2] // Extract the unit part (if any)

    // Multiply the numeric part by the corresponding unit (default is 1 if no unit)
    return number * (units[unit] || 1)
  }

  // Return NaN if the input doesn't match the expected format
  return NaN
}
