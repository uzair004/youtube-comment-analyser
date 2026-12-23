const { createClient } = require('./innertube/client')

/**
 * Fetch a video's captions as plain text plus timed segments.
 * Never throws: many videos have no captions, and that should not fail an
 * analysis.
 */
async function getTranscript(videoId) {
  try {
    const youtube = await createClient()
    // The web client stopped listing caption tracks; the Android one still does
    const info = await youtube.getBasicInfo(videoId, { client: 'ANDROID' })
    const tracks = info.captions?.caption_tracks || []
    const track = tracks.find((t) => t.language_code.startsWith('en')) || tracks[0]
    if (!track) return { available: false, error: 'This video has no captions' }

    const url = new URL(track.base_url)
    url.searchParams.set('fmt', 'json3')
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) })
    if (!res.ok) throw new Error(`Caption request failed (${res.status})`)

    const segments = parseCaptions(await res.json())
    if (segments.length === 0) return { available: false, error: 'Captions are empty' }

    return {
      available: true,
      language: track.language_code,
      content: segments.map((s) => s.text).join(' '),
      segments,
    }
  } catch (error) {
    return { available: false, error: error.message }
  }
}

/** Convert YouTube's json3 caption format to [{ text, start, duration }] in seconds */
function parseCaptions({ events = [] }) {
  return events
    .map((e) => ({
      text: (e.segs || []).map((s) => s.utf8).join('').replace(/\s+/g, ' ').trim(),
      start: (e.tStartMs || 0) / 1000,
      duration: (e.dDurationMs || 0) / 1000,
    }))
    .filter((s) => s.text)
}

module.exports = { getTranscript, parseCaptions }
