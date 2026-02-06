// Video detail page logic

const API_BASE = '/api'
let videoData = null

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search)
  const videoId = urlParams.get('id')

  if (!videoId) {
    showError('No video ID provided')
    return
  }

  loadVideo(videoId)
})

// Load video data
async function loadVideo(videoId) {
  try {
    const response = await fetch(`${API_BASE}/videos/${videoId}`)

    if (!response.ok) {
      throw new Error('Video not found')
    }

    const result = await response.json()

    if (!result.success) {
      throw new Error(result.error || 'Failed to load video')
    }

    videoData = result.data
    renderVideo(videoData)
  } catch (error) {
    showError('Failed to load video: ' + error.message)
  }
}

// Render video details
function renderVideo(data) {
  const video = data.video
  const comments = data.commentsByEmotion || {}
  const emotionCounts = data.emotionCounts || {}

  // Update page title
  document.title = `${video.title || 'Video'} - YouTube Comment Analyser`

  // Video header
  const thumbnailEl = document.getElementById('videoThumbnail')
  if (video.thumbnailUrl) {
    thumbnailEl.src = video.thumbnailUrl
    thumbnailEl.alt = video.title || 'Video thumbnail'
  } else {
    thumbnailEl.style.display = 'none'
  }

  document.getElementById('videoTitle').textContent =
    video.title || `Video ${video.youtubeId}`
  document.getElementById('channelName').textContent =
    video.channelName || 'Unknown channel'
  document.getElementById('viewCount').textContent = `${formatNumber(video.viewCount)} views`
  document.getElementById('likeCount').textContent = `${formatNumber(video.likeCount)} likes`
  document.getElementById('commentCount').textContent = `${data.totalAnalyzed} comments analyzed`

  // YouTube link
  document.getElementById(
    'youtubeLink'
  ).href = `https://www.youtube.com/watch?v=${video.youtubeId}`

  // Transcript insights link (show if video has transcript)
  if (video.hasTranscript) {
    const insightsLink = document.getElementById('insightsLink')
    insightsLink.href = `/insights.html?id=${video.id}`
    insightsLink.classList.remove('hidden')
  }

  // Dominant emotion
  if (video.dominantEmotion) {
    document.getElementById('dominantEmotion').innerHTML = `
            <span class="dominant-badge" style="background: ${getEmotionColor(video.dominantEmotion)}">
                ${getEmotionEmoji(video.dominantEmotion)} ${video.dominantEmotion}
            </span>
        `
  }

  // Video tags/keywords
  if (video.tags && video.tags.length > 0) {
    document.getElementById('tagsSection').classList.remove('hidden')
    document.getElementById('videoTags').innerHTML = video.tags
      .slice(0, 15) // Limit to 15 tags for cleaner display
      .map((tag) => `<span class="video-tag">${escapeHtml(tag)}</span>`)
      .join('')
  }

  // Emotion distribution bars
  renderEmotionBars(video.emotionScores || emotionCounts)

  // Transcript
  if (video.transcript && video.transcript.content) {
    document.getElementById('transcriptSection').classList.remove('hidden')
    document.getElementById('transcriptContent').textContent =
      truncate(video.transcript.content, 2000) +
      (video.transcript.content.length > 2000 ? '...' : '')
  }

  // Emotion tabs
  renderEmotionTabs(emotionCounts)

  // Show first emotion's comments
  const emotions = Object.keys(emotionCounts)
  if (emotions.length > 0) {
    selectEmotion(emotions[0], comments)
  }

  // Show content, hide loading
  document.getElementById('loading').classList.add('hidden')
  document.getElementById('videoDetails').classList.remove('hidden')
}

// Render emotion distribution bars
function renderEmotionBars(scores) {
  const container = document.getElementById('emotionBars')

  // Convert to percentages if needed
  const total = Object.values(scores).reduce((sum, val) => sum + val, 0)
  const isPercentage = total <= 1

  const sortedEmotions = Object.entries(scores)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])

  container.innerHTML = sortedEmotions
    .map(([emotion, value]) => {
      const percent = isPercentage
        ? Math.round(value * 100)
        : Math.round((value / total) * 100)
      return `
            <div class="emotion-bar-row">
                <div class="emotion-bar-label">
                    <span class="emotion-emoji">${getEmotionEmoji(emotion)}</span>
                    <span class="emotion-name">${emotion}</span>
                </div>
                <div class="emotion-bar-track">
                    <div class="emotion-bar-fill" style="width: ${percent}%; background: ${getEmotionColor(emotion)}"></div>
                </div>
                <span class="emotion-bar-value">${percent}%</span>
            </div>
        `
    })
    .join('')
}

// Render emotion tabs
function renderEmotionTabs(emotionCounts) {
  const container = document.getElementById('emotionTabs')

  // Clear and rebuild with safe DOM manipulation
  container.innerHTML = ''

  Object.entries(emotionCounts)
    .sort((a, b) => b[1] - a[1])
    .forEach(([emotion, count]) => {
      const button = document.createElement('button')
      button.className = 'emotion-tab'
      button.dataset.emotion = emotion

      const emoji = document.createTextNode(getEmotionEmoji(emotion) + ' ' + emotion + ' ')
      const countSpan = document.createElement('span')
      countSpan.className = 'count'
      countSpan.textContent = count

      button.appendChild(emoji)
      button.appendChild(countSpan)

      // Safe event handler
      button.addEventListener('click', () => selectEmotionTab(emotion))

      container.appendChild(button)
    })
}

// Select emotion tab
function selectEmotionTab(emotion) {
  // Update active tab
  document.querySelectorAll('.emotion-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.emotion === emotion)
  })

  // Render comments for this emotion
  const comments = videoData?.commentsByEmotion?.[emotion] || []
  renderComments(comments)
}

// Render comments
function renderComments(comments) {
  const container = document.getElementById('commentsContainer')

  if (comments.length === 0) {
    container.innerHTML = '<p class="no-comments">No comments for this emotion.</p>'
    return
  }

  container.innerHTML = comments
    .map(
      (comment) => `
            <div class="comment-card emotion-${comment.emotion}">
                <div class="comment-header">
                    <span class="comment-author">${comment.authorName || 'Anonymous'}</span>
                    <div class="comment-badges">
                        ${comment.isPinned ? '<span class="badge pinned">Pinned</span>' : ''}
                        ${comment.authorIsChannelOwner ? '<span class="badge owner">Creator</span>' : ''}
                    </div>
                </div>
                <p class="comment-text">${escapeHtml(comment.text)}</p>
                <div class="comment-footer">
                    <span class="comment-likes">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/>
                        </svg>
                        ${comment.likeCount || 0}
                    </span>
                    <span class="comment-certainty">${Math.round((comment.certainty || 0) * 100)}% certain</span>
                </div>
            </div>
        `
    )
    .join('')
}

// Helper: Select emotion (for initial load)
function selectEmotion(emotion, comments) {
  // Update active tab
  document.querySelectorAll('.emotion-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.emotion === emotion)
  })

  renderComments(comments[emotion] || [])
}

// Helper functions are now in constants.js:
// - formatNumber, truncate, escapeHtml
// - getEmotionColor, getEmotionEmoji

// UI state helpers
function showError(message) {
  document.getElementById('loading').classList.add('hidden')
  const errorEl = document.getElementById('error')
  document.getElementById('errorMessage').textContent = message
  errorEl.classList.remove('hidden')
}
