/**
 * Shared emotion constants for frontend
 * Single source of truth for emotion colors and emojis
 */
const EMOTION_COLORS = Object.freeze({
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
})

const EMOTION_EMOJIS = Object.freeze({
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
})

/**
 * Get color for an emotion
 * @param {string} emotion - Emotion key
 * @returns {string} Hex color code
 */
function getEmotionColor(emotion) {
  return EMOTION_COLORS[emotion] || '#666666'
}

/**
 * Get emoji for an emotion
 * @param {string} emotion - Emotion key
 * @returns {string} Emoji character
 */
function getEmotionEmoji(emotion) {
  return EMOTION_EMOJIS[emotion] || ''
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  if (!text) return ''
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

/**
 * Format large numbers (1000 -> 1K, 1000000 -> 1M)
 * @param {number} num - Number to format
 * @returns {string} Formatted number
 */
function formatNumber(num) {
  if (!num) return '0'
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
  return num.toString()
}

/**
 * Format date string to locale date
 * @param {string} dateStr - ISO date string
 * @returns {string} Formatted date
 */
function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString()
}

/**
 * Truncate string to specified length
 * @param {string} str - String to truncate
 * @param {number} length - Maximum length
 * @returns {string} Truncated string
 */
function truncate(str, length) {
  if (!str) return ''
  return str.length > length ? str.substring(0, length) + '...' : str
}
