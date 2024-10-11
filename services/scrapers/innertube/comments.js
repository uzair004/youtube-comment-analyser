const { Innertube } = require('youtubei.js')

let youtube = null

async function createInstance({ cache = false }) {
  if (cache && youtube) return youtube
  else return Innertube.create({ retrieve_player: false })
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

// function parseReplies() {

// }

async function getComments(videoUrl) {
  const youtube = await createInstance({ cache: true })

  if (!videoUrl) {
    videoUrl = 'https://www.youtube.com/watch?v=PHPVYH5I3SM'
  }

  const videoId = videoUrl.split('v=')[1]

  const comments = await youtube.getComments(videoId, 'TOP_COMMENTS')

  const { header, contents, has_continuation, page, getContinuation } = comments

  const { comments_count } = header

  const parsedComments = parseThreadList(contents)

  return parsedComments
}

// test()

module.exports = { getComments }
