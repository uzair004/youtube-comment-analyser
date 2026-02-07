import { ImageResponse } from 'next/og'

// Image metadata exports (required)
export const alt = 'Video Emotion Analysis'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Emotion gradient backgrounds - matching the share card
const EMOTION_GRADIENTS: Record<string, { start: string; end: string }> = {
  JOY: { start: '#667eea', end: '#764ba2' },
  LOVE: { start: '#f093fb', end: '#f5576c' },
  SURPRISE: { start: '#fa709a', end: '#fee140' },
  SADNESS: { start: '#4facfe', end: '#00f2fe' },
  ANGER: { start: '#ff416c', end: '#ff4b2b' },
  FEAR: { start: '#a18cd1', end: '#fbc2eb' },
  FUNNY: { start: '#f5af19', end: '#f12711' },
  EDUCATIONAL: { start: '#3f5efb', end: '#fc466b' },
  INSPIRING: { start: '#11998e', end: '#38ef7d' },
  QUESTIONS: { start: '#667eea', end: '#764ba2' },
  SUGGESTIONS: { start: '#00b09b', end: '#96c93d' },
  SPAM: { start: '#bdc3c7', end: '#2c3e50' },
}

const EMOTION_EMOJIS: Record<string, string> = {
  JOY: '😊',
  LOVE: '❤️',
  SURPRISE: '😮',
  SADNESS: '😢',
  ANGER: '😠',
  FEAR: '😨',
  FUNNY: '😂',
  EDUCATIONAL: '📚',
  INSPIRING: '✨',
  QUESTIONS: '❓',
  SUGGESTIONS: '💡',
  SPAM: '🚫',
}

const EMOTION_LABELS: Record<string, string> = {
  JOY: 'Joy',
  LOVE: 'Love',
  SURPRISE: 'Surprise',
  SADNESS: 'Sadness',
  ANGER: 'Anger',
  FEAR: 'Fear',
  FUNNY: 'Funny',
  EDUCATIONAL: 'Educational',
  INSPIRING: 'Inspiring',
  QUESTIONS: 'Questions',
  SUGGESTIONS: 'Suggestions',
  SPAM: 'Spam',
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  // Fetch video data from backend
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:3456/api'
  let videoData: {
    title: string
    channelName: string
    dominantEmotion: string
    emotionScores: Record<string, number>
  }

  try {
    const res = await fetch(`${backendUrl}/videos/${id}`, {
      next: { revalidate: 3600 }
    })
    if (!res.ok) throw new Error('Video not found')
    const json = await res.json()
    videoData = json.data.video
  } catch {
    // Fallback for missing video
    return new ImageResponse(
      (
        <div style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: '#ffffff',
          fontSize: 48,
        }}>
          Video Not Found
        </div>
      ),
      { ...size }
    )
  }

  const emotion = videoData.dominantEmotion || 'JOY'
  const gradient = EMOTION_GRADIENTS[emotion] || EMOTION_GRADIENTS.JOY
  const emoji = EMOTION_EMOJIS[emotion] || '😊'
  const label = EMOTION_LABELS[emotion] || 'Unknown'

  // Calculate percentage
  const scores = videoData.emotionScores || {}
  const total = Object.values(scores).reduce((a: number, b: number) => a + b, 0)
  const percentage = total > 0 ? Math.round((scores[emotion] / total) * 100) : 0

  // Truncate title if too long
  const title = videoData.title.length > 50
    ? videoData.title.substring(0, 47) + '...'
    : videoData.title

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: `linear-gradient(135deg, ${gradient.start} 0%, ${gradient.end} 100%)`,
        }}
      >
        {/* Main card */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '600px',
            backgroundColor: 'rgba(255, 255, 255, 0.15)',
            borderRadius: '32px',
            padding: '48px',
          }}
        >
          {/* Video title */}
          <div
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: '#ffffff',
              lineHeight: 1.3,
              marginBottom: '8px',
              display: 'flex',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 20,
              color: 'rgba(255, 255, 255, 0.7)',
              marginBottom: '40px',
              display: 'flex',
            }}
          >
            {videoData.channelName}
          </div>

          {/* Emoji and emotion */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '32px 0',
            }}
          >
            <div style={{ fontSize: 120, marginBottom: '16px', display: 'flex' }}>
              {emoji}
            </div>
            <div
              style={{
                fontSize: 48,
                fontWeight: 700,
                color: '#ffffff',
                marginBottom: '8px',
                display: 'flex',
              }}
            >
              {label}
            </div>
            <div
              style={{
                fontSize: 28,
                color: 'rgba(255, 255, 255, 0.8)',
                display: 'flex',
              }}
            >
              {percentage}% of comments
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '32px',
              paddingTop: '24px',
              borderTop: '1px solid rgba(255, 255, 255, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                color: 'rgba(255, 255, 255, 0.8)',
                fontSize: 20,
              }}
            >
              📊 YouTube Emotion Analyzer
            </div>
            <div
              style={{
                color: 'rgba(255, 255, 255, 0.6)',
                fontSize: 18,
                display: 'flex',
              }}
            >
              youtubeanalyzer.app
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
