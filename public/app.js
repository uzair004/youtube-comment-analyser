// DOM Elements
const analyzeForm = document.getElementById('analyzeForm')
const urlInput = document.getElementById('urlInput')
const analyzeBtn = document.getElementById('analyzeBtn')
const loadingSection = document.getElementById('loading')
const errorSection = document.getElementById('error')
const errorMessage = document.getElementById('errorMessage')
const resultsSection = document.getElementById('results')
const videoTitle = document.getElementById('videoTitle')
const totalComments = document.getElementById('totalComments')
const analyzedAt = document.getElementById('analyzedAt')
const emotionTabs = document.getElementById('emotionTabs')
const commentsContainer = document.getElementById('commentsContainer')
const historyList = document.getElementById('historyList')

// State
let currentData = null
let selectedEmotion = null

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadHistory()
  loadLeaderboardPreview()
})

// Event Listeners
analyzeForm.addEventListener('submit', handleAnalyze)

// Functions
async function handleAnalyze(e) {
  e.preventDefault()

  const url = urlInput.value.trim()
  if (!url) return

  showLoading()
  hideError()
  hideResults()

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })

    const result = await response.json()

    if (!result.success) {
      throw new Error(result.error || 'Analysis failed')
    }

    currentData = result.data
    displayResults(result.data)
    loadHistory()
  } catch (error) {
    showError(error.message)
  } finally {
    hideLoading()
  }
}

function displayResults(data) {
  // Video info
  videoTitle.textContent = data.video.title || `Video: ${data.video.youtubeId}`
  totalComments.textContent = `${data.totalAnalyzed} comments analyzed`
  analyzedAt.textContent = `Analyzed: ${new Date(data.video.analyzedAt).toLocaleDateString()}`

  // Emotion tabs
  renderEmotionTabs(data.commentsByEmotion)

  // Show first emotion by default
  const emotions = Object.keys(data.commentsByEmotion)
  if (emotions.length > 0) {
    selectEmotion(emotions[0])
  }

  showResults()
}

function renderEmotionTabs(commentsByEmotion) {
  emotionTabs.innerHTML = ''

  // Sort emotions by count (descending)
  const sortedEmotions = Object.entries(commentsByEmotion).sort(
    (a, b) => b[1].length - a[1].length
  )

  for (const [emotion, comments] of sortedEmotions) {
    const tab = document.createElement('button')
    tab.className = 'emotion-tab'
    tab.dataset.emotion = emotion
    tab.innerHTML = `${formatEmotionName(emotion)} <span class="count">${comments.length}</span>`
    tab.addEventListener('click', () => selectEmotion(emotion))
    emotionTabs.appendChild(tab)
  }
}

function selectEmotion(emotion) {
  selectedEmotion = emotion

  // Update tab states
  document.querySelectorAll('.emotion-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.emotion === emotion)
  })

  // Render comments for selected emotion
  renderComments(currentData.commentsByEmotion[emotion] || [])
}

function renderComments(comments) {
  commentsContainer.innerHTML = ''

  if (comments.length === 0) {
    commentsContainer.innerHTML =
      '<p class="no-comments">No comments in this category</p>'
    return
  }

  for (const comment of comments) {
    const card = createCommentCard(comment)
    commentsContainer.appendChild(card)
  }
}

function createCommentCard(comment) {
  const card = document.createElement('div')
  card.className = `comment-card emotion-${comment.emotion || 'UNKNOWN'}`

  if (comment.isPinned) card.classList.add('pinned')
  if (comment.authorIsChannelOwner) card.classList.add('owner')

  const badges = []
  if (comment.isPinned) badges.push('<span class="badge pinned">Pinned</span>')
  if (comment.authorIsChannelOwner)
    badges.push('<span class="badge owner">Creator</span>')

  card.innerHTML = `
        <div class="comment-header">
            <span class="comment-author">${escapeHtml(comment.authorName || 'Anonymous')}</span>
            <div class="comment-badges">${badges.join('')}</div>
        </div>
        <p class="comment-text">${escapeHtml(comment.text)}</p>
        <div class="comment-footer">
            <span class="comment-likes">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/>
                </svg>
                ${comment.likeCount || 0}
            </span>
            <span class="comment-certainty">${Math.round((comment.certainty || 0) * 100)}% certain</span>
        </div>
    `

  return card
}

async function loadHistory() {
  try {
    const response = await fetch('/api/videos')
    const result = await response.json()

    if (result.success && result.data.length > 0) {
      renderHistory(result.data)
    } else {
      historyList.innerHTML =
        '<p class="history-empty">No videos analyzed yet</p>'
    }
  } catch (error) {
    console.error('Failed to load history:', error)
    historyList.innerHTML =
      '<p class="history-empty">Failed to load history</p>'
  }
}

function renderHistory(videos) {
  historyList.innerHTML = ''

  for (const video of videos.slice(0, 5)) {
    const item = document.createElement('div')
    item.className = 'history-item'
    item.innerHTML = `
            <div class="history-item-info">
                <div class="history-item-title">${escapeHtml(video.title || video.youtubeId)}</div>
                <div class="history-item-meta">${video.analyzedComments} comments | ${new Date(video.analyzedAt).toLocaleDateString()}</div>
            </div>
        `
    item.addEventListener('click', () => loadVideo(video.id))
    historyList.appendChild(item)
  }
}

async function loadVideo(videoId) {
  showLoading()
  hideError()
  hideResults()

  try {
    const response = await fetch(`/api/videos/${videoId}`)
    const result = await response.json()

    if (!result.success) {
      throw new Error(result.error || 'Failed to load video')
    }

    currentData = result.data
    displayResults(result.data)
  } catch (error) {
    showError(error.message)
  } finally {
    hideLoading()
  }
}

// Utility functions
function formatEmotionName(emotion) {
  return emotion
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

function showLoading() {
  loadingSection.classList.remove('hidden')
  analyzeBtn.disabled = true
}

function hideLoading() {
  loadingSection.classList.add('hidden')
  analyzeBtn.disabled = false
}

function showError(message) {
  errorMessage.textContent = message
  errorSection.classList.remove('hidden')
}

function hideError() {
  errorSection.classList.add('hidden')
}

function showResults() {
  resultsSection.classList.remove('hidden')
}

function hideResults() {
  resultsSection.classList.add('hidden')
}

// Leaderboard Preview
async function loadLeaderboardPreview() {
  try {
    const response = await fetch('/api/leaderboard')
    const data = await response.json()

    if (data.categories && data.categories.length > 0) {
      renderLeaderboardPreview(data.categories.slice(0, 3))
    }
  } catch (error) {
    console.error('Failed to load leaderboard preview:', error)
  }
}

function renderLeaderboardPreview(categories) {
  const container = document.getElementById('previewCategories')
  const section = document.getElementById('leaderboardPreview')

  // Filter categories that have videos
  const categoriesWithVideos = categories.filter(
    (cat) => cat.videos && cat.videos.length > 0
  )

  if (categoriesWithVideos.length === 0) {
    return // Don't show preview if no videos
  }

  container.innerHTML = categoriesWithVideos
    .map(
      (category) => `
        <div class="preview-category">
            <div class="preview-category-header">
                <span class="preview-category-emoji">${category.emoji || ''}</span>
                <span class="preview-category-title">${category.title}</span>
            </div>
            ${category.videos
              .slice(0, 3)
              .map(
                (video, index) => `
                <div class="preview-video-item" onclick="window.location.href='/video.html?id=${video.id}'">
                    <span class="preview-video-rank">#${index + 1}</span>
                    <span class="preview-video-title">${escapeHtml(video.title || video.youtubeId)}</span>
                </div>
            `
              )
              .join('')}
        </div>
    `
    )
    .join('')

  section.classList.remove('hidden')
}
