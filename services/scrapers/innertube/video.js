const { Innertube } = require('youtubei.js')

let youtube = null

async function createInstance({ cache = false }) {
  if (cache && youtube) return youtube
  else return Innertube.create({ retrieve_player: false })
}

/**
 * Extract the best quality thumbnail URL from thumbnails array
 */
function getBestThumbnail(thumbnails) {
  if (!thumbnails || !Array.isArray(thumbnails) || thumbnails.length === 0) {
    return null
  }
  // Sort by width descending and get the largest
  const sorted = [...thumbnails].sort((a, b) => (b.width || 0) - (a.width || 0))
  return sorted[0]?.url || null
}

/**
 * Parse upload date from various formats
 */
function parseUploadDate(dateStr) {
  if (!dateStr) return null
  try {
    const date = new Date(dateStr)
    return isNaN(date.getTime()) ? null : date
  } catch {
    return null
  }
}

/**
 * Get comprehensive video metadata
 * Returns data matching the Prisma Video schema
 */
async function getVideoInfo(videoUrl) {
  if (!videoUrl) {
    videoUrl = 'https://www.youtube.com/watch?v=PHPVYH5I3SM'
  }

  const videoId = videoUrl.split('v=')[1]

  const youtube = await createInstance({ cache: true })
  const info = await youtube.getBasicInfo(videoId)
  const videoInfo = info.basic_info

  // Extract channel info safely
  const channel = videoInfo.channel || {}

  return {
    // Core identifiers
    youtubeId: videoInfo.id,

    // Basic metadata
    title: videoInfo.title || null,
    description: videoInfo.short_description || null,
    duration: videoInfo.duration || null, // in seconds
    category: videoInfo.category || null,
    tags: Array.isArray(videoInfo.tags) ? videoInfo.tags : [],

    // Stats
    viewCount: videoInfo.view_count || null,
    likeCount: videoInfo.like_count || null,

    // Media
    thumbnailUrl: getBestThumbnail(videoInfo.thumbnail),

    // Channel info
    channelId: videoInfo.channel_id || channel.id || null,
    channelName: channel.name || videoInfo.author || null,
    channelUrl: channel.url || null,

    // Dates
    uploadDate: parseUploadDate(videoInfo.publish_date),

    // Flags
    isPrivate: videoInfo.is_private || false,
    isLive: videoInfo.is_live || false,
    isFamilySafe: videoInfo.is_family_safe !== false,

    // Raw data for debugging (optional)
    _raw: {
      keywords: videoInfo.keywords,
      embed: videoInfo.embed,
      allowRatings: videoInfo.allow_ratings,
    },
  }
}

async function test() {
  const videoUrl = 'https://www.youtube.com/watch?v=PHPVYH5I3SM'
  const info = await getVideoInfo(videoUrl)
  console.log('Video Info:', JSON.stringify(info, null, 2))
}

// test()

module.exports = { getVideoInfo }
