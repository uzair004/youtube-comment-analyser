/**
 * Transcript service using youtube-transcript-plus
 * This package reliably fetches YouTube video transcripts/captions.
 */

const { YoutubeTranscript } = require('youtube-transcript-plus')

/**
 * Decode HTML entities in text
 * @param {string} text - Text with HTML entities
 * @returns {string} Decoded text
 */
function decodeHtmlEntities(text) {
  if (!text) return ''
  return text
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(num))
}

/**
 * Fetch transcript for a YouTube video
 * @param {string} videoId - YouTube video ID
 * @returns {Object} Transcript data or error info
 */
async function getTranscript(videoId) {
  try {
    const segments = await YoutubeTranscript.fetchTranscript(videoId)

    if (!segments || segments.length === 0) {
      return {
        available: false,
        error: 'No transcript available for this video',
      }
    }

    // Combine all segment text into full transcript (with HTML entity decoding)
    const fullText = segments.map((s) => decodeHtmlEntities(s.text)).join(' ')

    // Format segments with timing info (decode HTML entities in text)
    const formattedSegments = segments.map((s) => ({
      text: decodeHtmlEntities(s.text),
      start: s.offset / 1000, // Convert ms to seconds
      duration: s.duration / 1000,
      lang: s.lang || 'en',
    }))

    return {
      available: true,
      language: segments[0]?.lang || 'en',
      content: fullText,
      segments: formattedSegments,
      segmentCount: segments.length,
    }
  } catch (error) {
    return {
      available: false,
      error: error.message || 'Failed to fetch transcript',
    }
  }
}

/**
 * Check if transcript is available
 * @param {string} videoId - YouTube video ID
 * @returns {boolean}
 */
async function hasTranscript(videoId) {
  try {
    const segments = await YoutubeTranscript.fetchTranscript(videoId)
    return segments && segments.length > 0
  } catch {
    return false
  }
}

module.exports = { getTranscript, hasTranscript }
