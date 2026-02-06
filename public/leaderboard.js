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

  // Clear existing content
  tabsContainer.innerHTML = ''

  categories.forEach((cat) => {
    const button = document.createElement('button')
    button.className = 'category-tab'
    button.dataset.emotion = cat.emotion

    const emoji = document.createElement('span')
    emoji.className = 'tab-emoji'
    emoji.textContent = cat.emoji || ''

    const title = document.createElement('span')
    title.className = 'tab-title'
    title.textContent = cat.title

    const count = document.createElement('span')
    count.className = 'tab-count'
    count.textContent = cat.videos?.length || 0

    button.appendChild(emoji)
    button.appendChild(title)
    button.appendChild(count)

    // Safe event handler - no inline onclick
    button.addEventListener('click', () => selectCategory(cat.emotion))

    tabsContainer.appendChild(button)
  })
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

    // Add click handlers using event delegation
    videoList.querySelectorAll('.video-card').forEach((card) => {
      card.addEventListener('click', () => {
        const videoId = card.dataset.videoId
        if (videoId) viewVideo(parseInt(videoId, 10))
      })
      card.style.cursor = 'pointer'
    })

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
  const safeTitle = escapeHtml(video.title || `Video ${video.youtubeId}`)
  const safeChannel = escapeHtml(video.channelName || 'Unknown channel')
  const safeThumbnailAlt = escapeHtml(video.title || 'Video thumbnail')

  return `
        <div class="video-card" data-video-id="${video.id}">
            <div class="video-rank">#${rank}</div>
            <div class="video-thumbnail">
                ${
                  video.thumbnailUrl
                    ? `<img src="${escapeHtml(video.thumbnailUrl)}" alt="${safeThumbnailAlt}" loading="lazy">`
                    : '<div class="thumbnail-placeholder">No thumbnail</div>'
                }
            </div>
            <div class="video-details">
                <h3 class="video-title">${safeTitle}</h3>
                <p class="video-channel">${safeChannel}</p>
                <div class="video-stats">
                    <span class="stat">${formatNumber(video.viewCount)} views</span>
                    <span class="stat">${video.totalComments || 0} comments</span>
                </div>
                <div class="video-emotion">
                    <span class="emotion-badge" style="background: ${getEmotionColor(currentCategory)}">
                        ${escapeHtml(currentCategory)}: ${scorePercent}%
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

  // Clear and rebuild with safe DOM manipulation
  container.innerHTML = ''

  videos.forEach((video) => {
    const card = document.createElement('div')
    card.className = 'recent-video-card'
    card.style.cursor = 'pointer'

    const thumbnail = document.createElement('div')
    thumbnail.className = 'recent-thumbnail'
    if (video.thumbnailUrl) {
      const img = document.createElement('img')
      img.src = video.thumbnailUrl
      img.alt = video.title || 'Video'
      img.loading = 'lazy'
      thumbnail.appendChild(img)
    } else {
      const placeholder = document.createElement('div')
      placeholder.className = 'thumbnail-placeholder small'
      placeholder.textContent = 'No thumbnail'
      thumbnail.appendChild(placeholder)
    }

    const info = document.createElement('div')
    info.className = 'recent-info'

    const title = document.createElement('p')
    title.className = 'recent-title'
    title.textContent = truncate(video.title || video.youtubeId, 50)

    const meta = document.createElement('p')
    meta.className = 'recent-meta'
    const emotionText = video.dominantEmotion
      ? `${getEmotionEmoji(video.dominantEmotion)} ${video.dominantEmotion} \u2022 `
      : ''
    meta.textContent = emotionText + formatDate(video.analyzedAt)

    info.appendChild(title)
    info.appendChild(meta)

    card.appendChild(thumbnail)
    card.appendChild(info)

    // Safe click handler
    card.addEventListener('click', () => viewVideo(video.id))

    container.appendChild(card)
  })
}

// Navigate to video detail page
function viewVideo(videoId) {
  window.location.href = `/video.html?id=${videoId}`
}

// Helper functions are now in constants.js:
// - formatNumber, formatDate, truncate
// - getEmotionColor, getEmotionEmoji, escapeHtml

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
