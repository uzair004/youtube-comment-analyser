/**
 * Transcript service - Currently disabled due to YouTube API changes
 * The youtube-transcript and youtube-captions-scraper packages are not working reliably.
 * This can be re-enabled when a working solution is found.
 */

/**
 * Fetch transcript for a YouTube video
 * @param {string} videoId - YouTube video ID
 * @returns {Object} Transcript data or error info
 */
async function getTranscript(videoId) {
  // Transcript fetching is currently disabled
  // YouTube has changed their API and the available packages don't work reliably
  return {
    available: false,
    error: 'Transcript fetching is temporarily unavailable',
  }
}

/**
 * Check if transcript is available
 * @param {string} videoId - YouTube video ID
 * @returns {boolean}
 */
async function hasTranscript(videoId) {
  return false
}

module.exports = { getTranscript, hasTranscript }
