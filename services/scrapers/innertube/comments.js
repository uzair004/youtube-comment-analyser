const { Innertube } = require('youtubei.js')

let youtube = null

async function createInstance({ cache = false }) {
  if (cache && youtube) return youtube
  else return Innertube.create({ retrieve_player: false })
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

  return comments
}

module.exports = { getComments }
