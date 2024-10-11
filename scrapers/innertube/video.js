const { Innertube } = require('youtubei.js')

let youtube = null

async function createInstance({ cache = false }) {
  if (cache && youtube) return youtube
  else return Innertube.create({ retrieve_player: false })
}

async function getVideoInfo(videoUrl) {
  if (!videoUrl) {
    videoUrl = 'https://www.youtube.com/watch?v=PHPVYH5I3SM'
  }

  const videoId = videoUrl.split('v=')[1]

  const youtube = await createInstance({ cache: true })
  const { basic_info: videoInfo } = await youtube.getBasicInfo(videoId)

  return {
    id: videoInfo.id,
    title: videoInfo.title,
    duration: videoInfo.duration,
    short_description: videoInfo.short_description,
    allow_ratings: videoInfo.allow_ratings,
    view_count: videoInfo.view_count,
    author_name: videoInfo.author,
    is_private: videoInfo.is_private,
    is_live: videoInfo.is_live,
    is_live_content: videoInfo.is_live_content,
    is_crawlable: videoInfo.is_crawlable,
    is_family_safe: videoInfo.is_family_safe,

    channel_id: videoInfo.channel_id,
    channel: videoInfo.channel,
    category: videoInfo.category,
    tags: videoInfo.tags,
    like_count: videoInfo.like_count,

    keywords: videoInfo.keywords,
    tags: videoInfo.tags, // undefined | string
    channel: videoInfo.channel, // null | undefined | object
    /* channel data type
    {
      id: 'UCfTbnFryszAD4dvIw05Svog',
      name: 'InvestKaar',
      url: 'http://www.youtube.com/@InvestKaar'
    }
    */
    thumbnails: videoInfo.thumbnail, // null | undefined | object with width, height, url
    /*
    [
  Thumbnail {
    url: 'https://i.ytimg.com/vi/PHPVYH5I3SM/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLCybgznBiG9sKsTQ8fMtXraInd4jA',
    width: 336,
    height: 188
  },
  ]

    */
    embed: videoInfo.embed, // null | undefined | object
    /* embed data type
    {
      iframe_url: 'https://www.youtube.com/embed/PHPVYH5I3SM',
      flash_url: undefined,
      flash_secure_url: undefined,
      width: 1280,
      height: 720
    }
    */
  }
}

async function test() {
  const videoUrl = 'https://www.youtube.com/watch?v=PHPVYH5I3SM'
  const videoId = videoUrl.split('v=')[1]

  const info = await getVideoInfo(videoId)
}

// test()

module.exports = { getVideoInfo }
