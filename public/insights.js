// Transcript Insights Page Logic

const API_BASE = '/api'
let videoData = null
let insightsData = null
let videoId = null

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search)
  videoId = urlParams.get('id')

  if (!videoId) {
    showError('No video ID provided')
    return
  }

  loadVideoAndInsights(videoId)
})

// Load video data and check for existing insights
async function loadVideoAndInsights(id) {
  try {
    // First load video data
    const videoResponse = await fetch(`${API_BASE}/videos/${id}`)
    if (!videoResponse.ok) {
      throw new Error('Video not found')
    }

    const videoResult = await videoResponse.json()
    if (!videoResult.success) {
      throw new Error(videoResult.error || 'Failed to load video')
    }

    videoData = videoResult.data.video

    // Check if video has transcript
    if (!videoData.hasTranscript) {
      showNoTranscript()
      return
    }

    // Set up video info in header
    renderVideoHeader(videoData)

    // Try to load existing insights
    const insightsResponse = await fetch(`${API_BASE}/videos/${id}/transcript-insights`)
    const insightsResult = await insightsResponse.json()

    if (insightsResult.success && insightsResult.data) {
      // Has cached insights
      insightsData = insightsResult.data
      renderInsights(insightsData)
      showReanalyzeButton()
    } else {
      // No insights yet, show analyze button
      showAnalyzeButton()
    }

    // Show content
    hideLoading()
    document.getElementById('insightsContent').classList.remove('hidden')
  } catch (error) {
    showError('Failed to load video: ' + error.message)
  }
}

// Render video header
function renderVideoHeader(video) {
  document.getElementById('videoThumbnail').src = video.thumbnailUrl || ''
  document.getElementById('videoTitle').textContent = video.title || `Video ${video.youtubeId}`
  document.getElementById('channelName').textContent = video.channelName || 'Unknown channel'

  // Set back link
  const backLink = document.getElementById('backToVideo')
  backLink.href = `/video.html?id=${videoId}`

  const backLinkNoTranscript = document.getElementById('backToVideoNoTranscript')
  if (backLinkNoTranscript) {
    backLinkNoTranscript.href = `/video.html?id=${videoId}`
  }

  // Update page title
  document.title = `Insights: ${video.title || 'Video'} - YouTube Comment Analyser`
}

// Analyze transcript
async function analyzeTranscript() {
  showAnalyzingState()

  try {
    const response = await fetch(`${API_BASE}/videos/${videoId}/transcript-insights/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })

    const result = await response.json()

    if (!result.success) {
      throw new Error(result.error || 'Analysis failed')
    }

    insightsData = result.data
    renderInsights(insightsData)
    showReanalyzeButton()
    hideAnalyzingState()
  } catch (error) {
    hideAnalyzingState()
    showError('Analysis failed: ' + error.message)
  }
}

// Render all insights sections
function renderInsights(insights) {
  // Overview
  document.getElementById('overallTone').textContent = insights.overallTone || 'Unknown'
  document.getElementById('keyPointsCount').textContent = insights.keyPoints?.length || 0
  document.getElementById('referencesCount').textContent = insights.references?.length || 0
  document.getElementById('topicsCount').textContent = insights.topicSegments?.length || 0

  if (insights.analyzedAt) {
    document.getElementById('analyzedAt').textContent =
      `Analyzed: ${new Date(insights.analyzedAt).toLocaleString()}`
  }

  // Render each section
  renderKeyPoints(insights.keyPoints || [])
  renderActionItems(insights.creatorCTAs || [], insights.viewerTakeaways || [])
  renderReferences(insights.references || [])
  renderToneSegments(insights.toneSegments || [])
  renderTopicFlow(insights.topicSegments || [])

  // Show insights sections
  document.getElementById('insightsSections').classList.remove('hidden')
}

// Render key points
function renderKeyPoints(keyPoints) {
  const container = document.getElementById('keyPointsList')

  if (keyPoints.length === 0) {
    container.innerHTML = '<p class="empty-list">No key points identified</p>'
    return
  }

  container.innerHTML = keyPoints
    .map(
      (point) => `
      <div class="key-point-item">
        <span class="key-point-timestamp" onclick="openYouTubeAt(${point.timestamp || 0})">
          ${formatTimestamp(point.timestamp || 0)}
        </span>
        <span class="key-point-text">${escapeHtml(point.text)}</span>
      </div>
    `
    )
    .join('')
}

// Render action items
function renderActionItems(ctas, takeaways) {
  const ctasList = document.getElementById('creatorCTAsList')
  const takeawaysList = document.getElementById('viewerTakeawaysList')

  if (ctas.length === 0) {
    ctasList.innerHTML = '<li class="empty-list">None found</li>'
  } else {
    ctasList.innerHTML = ctas.map((cta) => `<li>${escapeHtml(cta)}</li>`).join('')
  }

  if (takeaways.length === 0) {
    takeawaysList.innerHTML = '<li class="empty-list">None found</li>'
  } else {
    takeawaysList.innerHTML = takeaways
      .map((takeaway) => `<li>${escapeHtml(takeaway)}</li>`)
      .join('')
  }
}

// Render references
function renderReferences(references) {
  const container = document.getElementById('referencesList')

  if (references.length === 0) {
    container.innerHTML = '<p class="empty-list">No references found</p>'
    return
  }

  container.innerHTML = references
    .map((ref) => `<span class="reference-tag">${escapeHtml(ref)}</span>`)
    .join('')
}

// Render tone segments
function renderToneSegments(segments) {
  const container = document.getElementById('toneSegmentsList')

  if (segments.length === 0) {
    container.innerHTML = '<p class="empty-list">No tone segments available</p>'
    return
  }

  container.innerHTML = segments
    .map(
      (segment) => `
      <div class="tone-segment-item">
        <span class="tone-segment-time">
          ${formatTimestamp(segment.start)} - ${formatTimestamp(segment.end)}
        </span>
        <span class="tone-segment-label">${escapeHtml(segment.tone)}</span>
      </div>
    `
    )
    .join('')
}

// Render topic flow (visualization + list)
function renderTopicFlow(segments) {
  const flowContainer = document.getElementById('topicFlow')
  const legendContainer = document.getElementById('topicFlowLegend')
  const listContainer = document.getElementById('topicSegmentsList')

  if (segments.length === 0) {
    flowContainer.innerHTML = ''
    legendContainer.innerHTML = ''
    listContainer.innerHTML = '<p class="empty-list">No topic segments available</p>'
    return
  }

  // Calculate total duration
  const totalDuration = Math.max(...segments.map((s) => s.end || 0), 1)

  // Render visual flow timeline
  flowContainer.innerHTML = segments
    .map((segment, index) => {
      const width = ((segment.end - segment.start) / totalDuration) * 100
      const colorClass = `topic-color-${index % 8}`
      const duration = segment.end - segment.start
      const durationStr = duration >= 60 ? `${Math.floor(duration / 60)}m ${Math.floor(duration % 60)}s` : `${Math.floor(duration)}s`
      const tooltip = `${segment.topic} (${formatTimestamp(segment.start)} - ${formatTimestamp(segment.end)}, ${durationStr})`
      return `
        <div class="topic-flow-segment ${colorClass}"
             style="width: ${width}%"
             data-tooltip="${escapeHtml(tooltip)}"
             title="${escapeHtml(tooltip)}"
             onclick="openYouTubeAt(${segment.start})">
          ${width > 10 ? escapeHtml(segment.topic) : ''}
        </div>
      `
    })
    .join('')

  // Render legend below timeline
  legendContainer.innerHTML = segments
    .map((segment, index) => {
      const colorClass = `topic-color-${index % 8}`
      return `
        <div class="topic-legend-item">
          <span class="topic-legend-color ${colorClass}"></span>
          <span>${escapeHtml(segment.topic)}</span>
        </div>
      `
    })
    .join('')

  // Render list
  listContainer.innerHTML = segments
    .map(
      (segment) => `
      <div class="topic-segment-item">
        <span class="topic-segment-time">
          ${formatTimestamp(segment.start)} - ${formatTimestamp(segment.end)}
        </span>
        <span class="topic-segment-title">${escapeHtml(segment.topic)}</span>
      </div>
    `
    )
    .join('')
}

// Open YouTube at specific timestamp
function openYouTubeAt(seconds) {
  if (videoData && videoData.youtubeId) {
    const url = `https://www.youtube.com/watch?v=${videoData.youtubeId}&t=${Math.floor(seconds)}s`
    window.open(url, '_blank')
  }
}

// Format timestamp (seconds to MM:SS)
function formatTimestamp(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

// Escape HTML
function escapeHtml(text) {
  if (!text) return ''
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

// UI State functions
function showLoading() {
  document.getElementById('loading').classList.remove('hidden')
}

function hideLoading() {
  document.getElementById('loading').classList.add('hidden')
}

function showError(message) {
  hideLoading()
  document.getElementById('insightsContent').classList.add('hidden')
  document.getElementById('noTranscript').classList.add('hidden')
  const errorSection = document.getElementById('error')
  document.getElementById('errorMessage').textContent = message
  errorSection.classList.remove('hidden')
}

function showNoTranscript() {
  hideLoading()
  document.getElementById('insightsContent').classList.add('hidden')
  document.getElementById('noTranscript').classList.remove('hidden')
}

function showAnalyzeButton() {
  const analyzeBtn = document.getElementById('analyzeBtn')
  analyzeBtn.classList.remove('hidden')
  analyzeBtn.onclick = analyzeTranscript

  document.getElementById('reanalyzeBtn').classList.add('hidden')
}

function showReanalyzeButton() {
  document.getElementById('analyzeBtn').classList.add('hidden')

  const reanalyzeBtn = document.getElementById('reanalyzeBtn')
  reanalyzeBtn.classList.remove('hidden')
  reanalyzeBtn.onclick = analyzeTranscript
}

function showAnalyzingState() {
  document.getElementById('analyzingState').classList.remove('hidden')
  document.getElementById('insightsSections').classList.add('hidden')
  document.getElementById('analyzeBtn').classList.add('hidden')
  document.getElementById('reanalyzeBtn').classList.add('hidden')
}

function hideAnalyzingState() {
  document.getElementById('analyzingState').classList.add('hidden')
}
