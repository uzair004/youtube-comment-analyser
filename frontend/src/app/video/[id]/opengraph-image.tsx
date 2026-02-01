import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// Image metadata exports (required)
export const alt = 'Video Emotion Analysis'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Emotion color mapping (inline to avoid imports that might not work in Edge runtime)
const EMOTION_COLORS: Record<string, string> = {
  JOY: '#4CAF50',
  LOVE: '#E91E63',
  SURPRISE: '#FF9800',
  SADNESS: '#2196F3',
  ANGER: '#F44336',
  FEAR: '#9C27B0',
  FUNNY: '#FFEB3B',
  EDUCATIONAL: '#607D8B',
  INSPIRING: '#00BCD4',
  QUESTIONS: '#3F51B5',
  SUGGESTIONS: '#009688',
  SPAM: '#9E9E9E',
}

const EMOTION_EMOJIS: Record<string, string> = {
  JOY: String.fromCodePoint(0x1F60A),      // Smiling face
  LOVE: String.fromCodePoint(0x2764, 0xFE0F), // Red heart
  SURPRISE: String.fromCodePoint(0x1F62E), // Face with open mouth
  SADNESS: String.fromCodePoint(0x1F622),  // Crying face
  ANGER: String.fromCodePoint(0x1F620),    // Angry face
  FEAR: String.fromCodePoint(0x1F628),     // Fearful face
  FUNNY: String.fromCodePoint(0x1F602),    // Face with tears of joy
  EDUCATIONAL: String.fromCodePoint(0x1F4DA), // Books
  INSPIRING: String.fromCodePoint(0x2728),  // Sparkles
  QUESTIONS: String.fromCodePoint(0x2753),  // Question mark
  SUGGESTIONS: String.fromCodePoint(0x1F4A1), // Light bulb
  SPAM: String.fromCodePoint(0x1F6AB),     // Prohibited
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
      next: { revalidate: 3600 } // Cache for 1 hour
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
          backgroundColor: '#0a0a0a',
          color: '#ffffff',
          fontSize: 32,
        }}>
          Video Not Found
        </div>
      ),
      { ...size }
    )
  }

  // Load font
  let fontData: ArrayBuffer | null = null
  try {
    const fontBuffer = await readFile(
      join(process.cwd(), 'public/fonts/Inter-SemiBold.otf')
    )
    // Convert Node.js Buffer to ArrayBuffer
    fontData = fontBuffer.buffer.slice(
      fontBuffer.byteOffset,
      fontBuffer.byteOffset + fontBuffer.byteLength
    )
  } catch {
    // Fallback without custom font
    fontData = null
  }

  const emotion = videoData.dominantEmotion || 'JOY'
  const color = EMOTION_COLORS[emotion] || '#757575'
  const emoji = EMOTION_EMOJIS[emotion] || '?'
  const label = EMOTION_LABELS[emotion] || 'Unknown'

  // Calculate percentage
  const scores = videoData.emotionScores || {}
  const total = Object.values(scores).reduce((a: number, b: number) => a + b, 0)
  const percentage = total > 0 ? Math.round((scores[emotion] / total) * 100) : 0

  // Truncate title if too long
  const title = videoData.title.length > 60
    ? videoData.title.substring(0, 57) + '...'
    : videoData.title

  return new ImageResponse(
    (
      <div style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0a0a0a',
        padding: '40px',
      }}>
        {/* Receipt card */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#fefefe',
          padding: '40px',
          borderRadius: '12px',
          width: '500px',
          fontFamily: 'Inter, monospace',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        }}>
          {/* Header */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            borderBottom: '3px dashed #d1d5db',
            paddingBottom: '20px',
            marginBottom: '20px',
          }}>
            <div style={{
              fontSize: 18,
              letterSpacing: '0.15em',
              color: '#374151',
              fontWeight: 600,
            }}>
              *** EMOTION RECEIPT ***
            </div>
            <div style={{
              fontSize: 12,
              color: '#9ca3af',
              marginTop: '4px',
            }}>
              YouTube Comment Analyzer
            </div>
          </div>

          {/* Video info */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            marginBottom: '24px',
          }}>
            <div style={{
              fontSize: 16,
              fontWeight: 600,
              color: '#111827',
              lineHeight: 1.3,
            }}>
              {title}
            </div>
            <div style={{
              fontSize: 14,
              color: '#6b7280',
              marginTop: '4px',
            }}>
              {videoData.channelName}
            </div>
          </div>

          {/* Main emotion */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '32px 20px',
            borderRadius: '12px',
            backgroundColor: `${color}15`,
            marginBottom: '24px',
          }}>
            <div style={{ fontSize: 72 }}>
              {emoji}
            </div>
            <div style={{
              fontSize: 28,
              fontWeight: 700,
              color: color,
              marginTop: '12px',
            }}>
              Viewers felt {label}
            </div>
            <div style={{
              fontSize: 18,
              color: '#6b7280',
              marginTop: '8px',
            }}>
              {percentage}% of comments
            </div>
          </div>

          {/* Footer */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            borderTop: '3px dashed #d1d5db',
            paddingTop: '20px',
            color: '#9ca3af',
            fontSize: 12,
          }}>
            <div>youtubeanalyzer.app</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fontData ? [
        {
          name: 'Inter',
          data: fontData,
          style: 'normal' as const,
          weight: 600 as const,
        },
      ] : [],
    }
  )
}
