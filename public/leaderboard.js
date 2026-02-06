// Leaderboard page logic

const API_BASE = '/api'
let currentCategory = 'FUNNY'
let categories = []

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadCategories()
  loadRecentVideos()
})

// Load leaderboard categories
async function loadCategories() {
  try {
    showLoading(true)
    const response = await fetch(`${API_BASE}/leaderboard`)
    const data = await response.json()

    categories = data.categories || []

    renderCategoryTabs(categories)

    // Load first category by default
    if (categories.length > 0) {
      selectCategory(categories[0].emotion)
    } else {
      showEmpty()
    }
  } catch (error) {
    showError('Failed to load leaderboard: ' + error.message)
  } finally {
    showLoading(false)
  }
}

// Render category tabs
function renderCategoryTabs(categories) {
  const tabsContainer = document.getElementById('categoryTabs')

  tabsContainer.innerHTML = categories
    .map(
      (cat) => `
        <button class="category-tab" data-emotion="${cat.emotion}" onclick="selectCategory('${cat.emotion}')">
            <span class="tab-emoji">${cat.emoji || ''}</span>
            <span class="tab-title">${cat.title}</span>
            <span class="tab-count">${cat.videos?.length || 0}</span>
        </button>
    `
    )
    .join('')
}

// Select a category
function selectCategory(emotion) {
  currentCategory = emotion

  // Update active tab
  document.querySelectorAll('.category-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.emotion === emotion)
  })

  // Find category data
  const category = categories.find((c) => c.emotion === emotion)

  if (category) {
    renderCategoryContent(category)
  }
}

// Render category content
function renderCategoryContent(category) {
  const content = document.getElementById('leaderboardContent')
  const videoList = document.getElementById('videoList')
  const emptyState = document.getElementById('emptyState')

  // Update header
  document.getElementById('categoryEmoji').textContent = category.emoji || ''
  document.getElementById('categoryTitle').textContent = category.title
  document.getElementById('categoryDescription').textContent =
    category.description || ''

  // Render videos
  if (category.videos && category.videos.length > 0) {
    videoList.innerHTML = category.videos
      .map((video, index) => renderVideoCard(video, index + 1))
      .join('')
    videoList.classList.remove('hidden')
    emptyState.classList.add('hidden')
  } else {
    videoList.classList.add('hidden')
    emptyState.classList.remove('hidden')
  }

  content.classList.remove('hidden')
}

// Render a video card
function renderVideoCard(video, rank) {
  const emotionScore = video.emotionScores?.[currentCategory]
  const scorePercent = emotionScore ? Math.round(emotionScore * 100) : 0

  return `
        <div class="video-card" onclick="viewVideo(${video.id})">
            <div class="video-rank">#${rank}</div>
            <div class="video-thumbnail">
                ${
                  video.thumbnailUrl
                    ? `<img src="${video.thumbnailUrl}" alt="${video.title || 'Video thumbnail'}" loading="lazy">`
                    : '<div class="thumbnail-placeholder">No thumbnail</div>'
                }
            </div>
            <div class="video-details">
                <h3 class="video-title">${video.title || `Video ${video.youtubeId}`}</h3>
                <p class="video-channel">${video.channelName || 'Unknown channel'}</p>
                <div class="video-stats">
                    <span class="stat">${formatNumber(video.viewCount)} views</span>
                    <span class="stat">${video.totalComments || 0} comments</span>
                </div>
                <div class="video-emotion">
                    <span class="emotion-badge" style="background: ${getEmotionColor(currentCategory)}">
                        ${currentCategory}: ${scorePercent}%
                    </span>
                </div>
            </div>
        </div>
    `
}

// Load recent videos
async function loadRecentVideos() {
  try {
    const response = await fetch(`${API_BASE}/leaderboard/recent?limit=5`)
    const data = await response.json()

    renderRecentVideos(data.videos || [])
  } catch (error) {
    console.error('Failed to load recent videos:', error)
  }
}

// Render recent videos
function renderRecentVideos(videos) {
  const container = document.getElementById('recentVideos')

  if (videos.length === 0) {
    container.innerHTML =
      '<p class="empty-message">No videos analyzed yet. <a href="/">Analyze one now!</a></p>'
    return
  }

  container.innerHTML = videos
    .map(
      (video) => `
        <div class="recent-video-card" onclick="viewVideo(${video.id})">
            <div class="recent-thumbnail">
                ${
                  video.thumbnailUrl
                    ? `<img src="${video.thumbnailUrl}" alt="${video.title || 'Video'}" loading="lazy">`
                    : '<div class="thumbnail-placeholder small">No thumbnail</div>'
                }
            </div>
            <div class="recent-info">
                <p class="recent-title">${truncate(video.title || video.youtubeId, 50)}</p>
                <p class="recent-meta">
                    ${video.dominantEmotion ? `${getEmotionEmoji(video.dominantEmotion)} ${video.dominantEmotion}` : ''}
                    &bull; ${formatDate(video.analyzedAt)}
                </p>
            </div>
        </div>
    `
    )
    .join('')
}

// Navigate to video detail page
function viewVideo(videoId) {
  window.location.href = `/video.html?id=${videoId}`
}

// Helper functions
function formatNumber(num) {
  if (!num) return '0'
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
  return num.toString()
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString()
}

function truncate(str, length) {
  if (!str) return ''
  return str.length > length ? str.substring(0, length) + '...' : str
}

function getEmotionColor(emotion) {
  const colors = {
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
  return colors[emotion] || '#666'
}

function getEmotionEmoji(emotion) {
  const emojis = {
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
  return emojis[emotion] || ''
}

// UI state helpers
function showLoading(show) {
  document.getElementById('loading').classList.toggle('hidden', !show)
}

function showError(message) {
  const errorEl = document.getElementById('error')
  document.getElementById('errorMessage').textContent = message
  errorEl.classList.remove('hidden')
}

function showEmpty() {
  document.getElementById('leaderboardContent').classList.remove('hidden')
  document.getElementById('videoList').classList.add('hidden')
  document.getElementById('emptyState').classList.remove('hidden')
}
