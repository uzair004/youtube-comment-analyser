/**
 * YouTube Comment Analyser - Emotion Taxonomy
 *
 * Hybrid approach combining:
 * - Psychological foundations (Ekman's 6 basic emotions, Plutchik's wheel)
 * - YouTube-specific categories for creator insights
 *
 * Total: 12 categories (6 core + 6 YouTube-specific)
 */

// Main emotion definitions with metadata
const EMOTIONS = Object.freeze({
  // Core Emotions (Psychological)
  JOY: {
    id: 'JOY',
    label: 'Joy',
    emoji: '😊',
    color: '#4CAF50',
    description: 'Happiness, delight, amusement',
    leaderboardLabel: 'Most Joyful',
  },
  LOVE: {
    id: 'LOVE',
    label: 'Love',
    emoji: '❤️',
    color: '#E91E63',
    description: 'Admiration, appreciation, praise, gratitude',
    leaderboardLabel: 'Most Loved',
  },
  SURPRISE: {
    id: 'SURPRISE',
    label: 'Surprise',
    emoji: '😮',
    color: '#FF9800',
    description: 'Amazement, shock, unexpected reactions',
    leaderboardLabel: 'Most Surprising',
  },
  SADNESS: {
    id: 'SADNESS',
    label: 'Sadness',
    emoji: '😢',
    color: '#2196F3',
    description: 'Disappointment, grief, heartbreak',
    leaderboardLabel: 'Most Emotional',
  },
  ANGER: {
    id: 'ANGER',
    label: 'Anger',
    emoji: '😠',
    color: '#F44336',
    description: 'Frustration, outrage, provocation',
    leaderboardLabel: 'Most Controversial',
  },
  FEAR: {
    id: 'FEAR',
    label: 'Fear',
    emoji: '😨',
    color: '#9C27B0',
    description: 'Anxiety, concern, worry',
    leaderboardLabel: 'Most Concerning',
  },

  // YouTube-Specific Emotions
  FUNNY: {
    id: 'FUNNY',
    label: 'Funny',
    emoji: '😂',
    color: '#FFEB3B',
    description: 'Humor, comedy, entertainment',
    leaderboardLabel: 'Funniest',
  },
  EDUCATIONAL: {
    id: 'EDUCATIONAL',
    label: 'Educational',
    emoji: '📚',
    color: '#607D8B',
    description: 'Informative, insightful, learning',
    leaderboardLabel: 'Most Educational',
  },
  INSPIRING: {
    id: 'INSPIRING',
    label: 'Inspiring',
    emoji: '✨',
    color: '#00BCD4',
    description: 'Motivational, uplifting comments',
    leaderboardLabel: 'Most Inspiring',
  },
  QUESTIONS: {
    id: 'QUESTIONS',
    label: 'Questions',
    emoji: '❓',
    color: '#3F51B5',
    description: 'Curiosity, seeking information',
    leaderboardLabel: 'Most Discussed',
  },
  SUGGESTIONS: {
    id: 'SUGGESTIONS',
    label: 'Suggestions',
    emoji: '💡',
    color: '#009688',
    description: 'Feature requests, ideas, feedback',
    leaderboardLabel: 'Most Feedback',
  },
  SPAM: {
    id: 'SPAM',
    label: 'Spam',
    emoji: '🚫',
    color: '#9E9E9E',
    description: 'Promotional, irrelevant content',
    leaderboardLabel: null, // Excluded from leaderboard
    hidden: true,
  },
})

// Leaderboard categories (ordered by priority)
const LEADERBOARD_CATEGORIES = [
  {
    emotion: 'FUNNY',
    title: 'Funniest',
    description: 'Videos with the most humorous comments',
  },
  {
    emotion: 'LOVE',
    title: 'Most Loved',
    description: 'Videos with the most appreciative comments',
  },
  {
    emotion: 'EDUCATIONAL',
    title: 'Most Educational',
    description: 'Videos with informative discussions',
  },
  {
    emotion: 'INSPIRING',
    title: 'Most Inspiring',
    description: 'Videos that motivate viewers',
  },
  {
    emotion: 'ANGER',
    title: 'Most Controversial',
    description: 'Videos sparking heated debates',
  },
  {
    emotion: 'SURPRISE',
    title: 'Most Surprising',
    description: 'Videos with unexpected content',
  },
  {
    emotion: 'JOY',
    title: 'Most Joyful',
    description: 'Videos spreading happiness',
  },
  {
    emotion: 'QUESTIONS',
    title: 'Most Discussed',
    description: 'Videos generating the most questions',
  },
]

// Simple enum for Gemini/sentiment analysis
const EMOTION_ENUMS = Object.freeze(
  Object.keys(EMOTIONS).reduce((acc, key) => {
    acc[key] = key
    return acc
  }, {})
)

// List of emotion keys for prompts
const emotionsList = Object.keys(EMOTIONS)

// Get visible emotions (not hidden)
const visibleEmotions = Object.values(EMOTIONS).filter((e) => !e.hidden)

/**
 * Emotion Groups for Simplified Display
 * Groups 12 emotions into 4 user-friendly categories
 * Based on UX research: users process 5-7 items at a glance
 */
const EMOTION_GROUPS = Object.freeze({
  POSITIVE: {
    emotions: ['JOY', 'LOVE', 'FUNNY', 'INSPIRING'],
    label: 'Positive',
    emoji: '😊',
    color: '#4CAF50',
    description: 'Happy, appreciative, and uplifting reactions',
  },
  INFORMATIVE: {
    emotions: ['EDUCATIONAL', 'QUESTIONS', 'SUGGESTIONS'],
    label: 'Informative',
    emoji: '📚',
    color: '#607D8B',
    description: 'Questions, answers, and helpful feedback',
  },
  NEGATIVE: {
    emotions: ['ANGER', 'SADNESS', 'FEAR'],
    label: 'Critical',
    emoji: '😔',
    color: '#F44336',
    description: 'Concerns, frustrations, and criticism',
  },
  SURPRISING: {
    emotions: ['SURPRISE'],
    label: 'Surprising',
    emoji: '😮',
    color: '#FF9800',
    description: 'Unexpected or shocking reactions',
  },
  // SPAM is hidden from grouped view
})

/**
 * Calculate grouped emotion scores from detailed scores
 * @param {Object} scores - Object with emotion keys and percentage values
 * @returns {Object} Grouped scores by category
 */
function groupEmotionScores(scores) {
  const grouped = {}

  for (const [groupKey, groupConfig] of Object.entries(EMOTION_GROUPS)) {
    grouped[groupKey] = {
      ...groupConfig,
      score: groupConfig.emotions.reduce((sum, emotion) => {
        return sum + (scores[emotion] || 0)
      }, 0),
      breakdown: groupConfig.emotions.map(emotion => ({
        emotion,
        score: scores[emotion] || 0,
        ...EMOTIONS[emotion],
      })).filter(e => e.score > 0),
    }
  }

  return grouped
}

/**
 * Get emotions by group
 * @param {string} groupKey - Group key (POSITIVE, NEGATIVE, etc.)
 * @returns {string[]} Array of emotion keys in that group
 */
function getEmotionsByGroup(groupKey) {
  return EMOTION_GROUPS[groupKey]?.emotions || []
}

// Mapping from old emotions to new (for migration)
const EMOTION_MIGRATION_MAP = {
  PROMOTION: 'SPAM',
  IRRELEVANT: 'SPAM',
  AGREEMENT: 'LOVE',
  GRATITUDE: 'LOVE',
  INFORMATIVE: 'EDUCATIONAL',
  PROVOCATION: 'ANGER',
  // Keep these as-is
  JOY: 'JOY',
  SURPRISE: 'SURPRISE',
  SADNESS: 'SADNESS',
  FEAR: 'FEAR',
  LOVE: 'LOVE',
  QUESTIONS: 'QUESTIONS',
  SUGGESTIONS: 'SUGGESTIONS',
  SPAM: 'SPAM',
}

/**
 * Migrate old emotion to new taxonomy
 * @param {string} oldEmotion - Old emotion key
 * @returns {string} New emotion key
 */
function migrateEmotion(oldEmotion) {
  return EMOTION_MIGRATION_MAP[oldEmotion] || oldEmotion
}

module.exports = {
  EMOTIONS,
  EMOTION_ENUMS,
  emotionsList,
  LEADERBOARD_CATEGORIES,
  visibleEmotions,
  migrateEmotion,
  // Emotion grouping for simplified display
  EMOTION_GROUPS,
  groupEmotionScores,
  getEmotionsByGroup,
}
