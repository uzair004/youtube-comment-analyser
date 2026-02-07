/**
 * Shared emotion constants and utilities for YouTube comment analysis
 */

export const EMOTIONS = {
  JOY: { color: '#4CAF50', emoji: '😊', label: 'Joy', leaderboardLabel: 'Most Joyful' },
  LOVE: { color: '#E91E63', emoji: '❤️', label: 'Love', leaderboardLabel: 'Most Loved' },
  SURPRISE: { color: '#FF9800', emoji: '😮', label: 'Surprise', leaderboardLabel: 'Most Surprising' },
  SADNESS: { color: '#2196F3', emoji: '😢', label: 'Sadness', leaderboardLabel: 'Most Heartfelt' },
  ANGER: { color: '#F44336', emoji: '😠', label: 'Anger', leaderboardLabel: 'Most Controversial' },
  FEAR: { color: '#9C27B0', emoji: '😨', label: 'Fear', leaderboardLabel: 'Most Concerning' },
  FUNNY: { color: '#FFEB3B', emoji: '😂', label: 'Funny', leaderboardLabel: 'Funniest' },
  EDUCATIONAL: { color: '#607D8B', emoji: '📚', label: 'Educational', leaderboardLabel: 'Most Educational' },
  INSPIRING: { color: '#00BCD4', emoji: '✨', label: 'Inspiring', leaderboardLabel: 'Most Inspiring' },
  QUESTIONS: { color: '#3F51B5', emoji: '❓', label: 'Questions', leaderboardLabel: 'Q&A Heavy' },
  SUGGESTIONS: { color: '#009688', emoji: '💡', label: 'Suggestions', leaderboardLabel: 'Most Feedback' },
  SPAM: { color: '#9E9E9E', emoji: '🚫', label: 'Spam', leaderboardLabel: 'Spam' },
} as const;

/**
 * Type representing the structure of an emotion entry
 */
export type Emotion = {
  color: string;
  emoji: string;
  label: string;
  leaderboardLabel: string;
};

/**
 * Type representing valid emotion keys
 */
export type EmotionKey = keyof typeof EMOTIONS;

/**
 * Emotion group configuration
 */
export type EmotionGroupKey = 'POSITIVE' | 'INFORMATIVE' | 'NEGATIVE' | 'SURPRISING';

export interface EmotionGroup {
  emotions: EmotionKey[];
  label: string;
  emoji: string;
  color: string;
  description: string;
}

export interface GroupedScore extends EmotionGroup {
  score: number;
  breakdown: Array<{
    emotion: EmotionKey;
    score: number;
    color: string;
    emoji: string;
    label: string;
  }>;
}

/**
 * Array of all emotion keys
 */
export const EMOTION_KEYS = Object.keys(EMOTIONS) as EmotionKey[];

/**
 * Emotion Groups for Simplified Display
 */
export const EMOTION_GROUPS: Record<EmotionGroupKey, EmotionGroup> = {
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
};

export const EMOTION_GROUP_KEYS = Object.keys(EMOTION_GROUPS) as EmotionGroupKey[];

/**
 * Calculate grouped emotion scores from detailed scores
 * @param scores - Object with emotion keys and percentage values
 * @returns Grouped scores by category
 */
export function groupEmotionScores(
  scores: Record<string, number>
): Record<EmotionGroupKey, GroupedScore> {
  const grouped = {} as Record<EmotionGroupKey, GroupedScore>;

  for (const [groupKey, groupConfig] of Object.entries(EMOTION_GROUPS)) {
    const typedKey = groupKey as EmotionGroupKey;
    grouped[typedKey] = {
      ...groupConfig,
      score: groupConfig.emotions.reduce((sum, emotion) => {
        return sum + (scores[emotion] || 0);
      }, 0),
      breakdown: groupConfig.emotions
        .map((emotion) => ({
          emotion,
          score: scores[emotion] || 0,
          color: EMOTIONS[emotion].color,
          emoji: EMOTIONS[emotion].emoji,
          label: EMOTIONS[emotion].label,
        }))
        .filter((e) => e.score > 0),
    };
  }

  return grouped;
}

/**
 * Emotions to display in leaderboards (excludes SPAM)
 */
export const LEADERBOARD_EMOTIONS: EmotionKey[] = EMOTION_KEYS.filter(
  (key) => key !== 'SPAM'
);

/**
 * Default fallback values for unknown emotions
 */
const DEFAULT_COLOR = '#757575';
const DEFAULT_EMOJI = '❓';
const DEFAULT_LABEL = 'Unknown';
const DEFAULT_LEADERBOARD_LABEL = 'Unknown';

/**
 * Normalizes an emotion string to match EMOTIONS keys
 * Handles various formats: lowercase, uppercase, mixed case
 */
function normalizeEmotionKey(emotion: string): EmotionKey | null {
  const normalized = emotion.toUpperCase() as EmotionKey;
  return normalized in EMOTIONS ? normalized : null;
}

/**
 * Gets the color for a given emotion
 * @param emotion - The emotion key (case-insensitive)
 * @returns The hex color string for the emotion, or default gray if not found
 */
export function getEmotionColor(emotion: string): string {
  const key = normalizeEmotionKey(emotion);
  return key ? EMOTIONS[key].color : DEFAULT_COLOR;
}

/**
 * Gets the emoji for a given emotion
 * @param emotion - The emotion key (case-insensitive)
 * @returns The emoji string for the emotion, or default if not found
 */
export function getEmotionEmoji(emotion: string): string {
  const key = normalizeEmotionKey(emotion);
  return key ? EMOTIONS[key].emoji : DEFAULT_EMOJI;
}

/**
 * Gets the display label for a given emotion
 * @param emotion - The emotion key (case-insensitive)
 * @returns The human-readable label for the emotion, or default if not found
 */
export function getEmotionLabel(emotion: string): string {
  const key = normalizeEmotionKey(emotion);
  return key ? EMOTIONS[key].label : DEFAULT_LABEL;
}

/**
 * Gets the leaderboard label for a given emotion
 * @param emotion - The emotion key (case-insensitive)
 * @returns The leaderboard-specific label for the emotion, or default if not found
 */
export function getLeaderboardLabel(emotion: string): string {
  const key = normalizeEmotionKey(emotion);
  return key ? EMOTIONS[key].leaderboardLabel : DEFAULT_LEADERBOARD_LABEL;
}

/**
 * Gets all emotion properties for a given emotion key
 * @param emotion - The emotion key (case-insensitive)
 * @returns The full emotion object or null if not found
 */
export function getEmotion(emotion: string): Emotion | null {
  const key = normalizeEmotionKey(emotion);
  return key ? { ...EMOTIONS[key] } : null;
}

/**
 * Checks if a string is a valid emotion key
 * @param emotion - The string to check
 * @returns True if the string is a valid emotion key
 */
export function isValidEmotion(emotion: string): emotion is EmotionKey {
  return normalizeEmotionKey(emotion) !== null;
}
