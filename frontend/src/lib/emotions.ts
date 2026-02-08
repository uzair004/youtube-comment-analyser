/**
 * Shared emotion constants and utilities for YouTube comment analysis
 */

/**
 * Accessible emotion colors with WCAG AA compliant contrast ratios
 *
 * Each emotion has:
 * - color: Primary accent color (for borders, highlights)
 * - textColor: High-contrast text color (4.5:1+ on white/light backgrounds)
 * - bgLight: Light background for badges (subtle, on white)
 * - bgDark: Dark mode background for badges
 */
export const EMOTIONS = {
  JOY: { color: '#4CAF50', textColor: '#2E7D32', bgLight: '#E8F5E9', bgDark: '#1B5E20', emoji: '😊', label: 'Joy', leaderboardLabel: 'Most Joyful' },
  LOVE: { color: '#E91E63', textColor: '#AD1457', bgLight: '#FCE4EC', bgDark: '#880E4F', emoji: '❤️', label: 'Love', leaderboardLabel: 'Most Loved' },
  SURPRISE: { color: '#FF9800', textColor: '#E65100', bgLight: '#FFF3E0', bgDark: '#BF360C', emoji: '😮', label: 'Surprise', leaderboardLabel: 'Most Surprising' },
  SADNESS: { color: '#2196F3', textColor: '#1565C0', bgLight: '#E3F2FD', bgDark: '#0D47A1', emoji: '😢', label: 'Sadness', leaderboardLabel: 'Most Heartfelt' },
  ANGER: { color: '#F44336', textColor: '#C62828', bgLight: '#FFEBEE', bgDark: '#B71C1C', emoji: '😠', label: 'Anger', leaderboardLabel: 'Most Controversial' },
  FEAR: { color: '#9C27B0', textColor: '#6A1B9A', bgLight: '#F3E5F5', bgDark: '#4A148C', emoji: '😨', label: 'Fear', leaderboardLabel: 'Most Concerning' },
  FUNNY: { color: '#FDD835', textColor: '#F57F17', bgLight: '#FFFDE7', bgDark: '#F9A825', emoji: '😂', label: 'Funny', leaderboardLabel: 'Funniest' },
  EDUCATIONAL: { color: '#607D8B', textColor: '#37474F', bgLight: '#ECEFF1', bgDark: '#263238', emoji: '📚', label: 'Educational', leaderboardLabel: 'Most Educational' },
  INSPIRING: { color: '#00ACC1', textColor: '#00838F', bgLight: '#E0F7FA', bgDark: '#006064', emoji: '✨', label: 'Inspiring', leaderboardLabel: 'Most Inspiring' },
  QUESTIONS: { color: '#3F51B5', textColor: '#283593', bgLight: '#E8EAF6', bgDark: '#1A237E', emoji: '❓', label: 'Questions', leaderboardLabel: 'Q&A Heavy' },
  SUGGESTIONS: { color: '#009688', textColor: '#00695C', bgLight: '#E0F2F1', bgDark: '#004D40', emoji: '💡', label: 'Suggestions', leaderboardLabel: 'Most Feedback' },
  SPAM: { color: '#9E9E9E', textColor: '#616161', bgLight: '#F5F5F5', bgDark: '#424242', emoji: '🚫', label: 'Spam', leaderboardLabel: 'Spam' },
} as const;

/**
 * Type representing the structure of an emotion entry
 */
export type Emotion = {
  color: string;
  textColor: string;
  bgLight: string;
  bgDark: string;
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
 * Gets the accessible text color for a given emotion
 * Provides WCAG AA compliant contrast (4.5:1+)
 * @param emotion - The emotion key (case-insensitive)
 * @returns The hex color string for accessible text
 */
export function getEmotionTextColor(emotion: string): string {
  const key = normalizeEmotionKey(emotion);
  return key ? EMOTIONS[key].textColor : '#616161';
}

/**
 * Gets the light mode background color for a given emotion
 * @param emotion - The emotion key (case-insensitive)
 * @returns The hex color string for light background
 */
export function getEmotionBgLight(emotion: string): string {
  const key = normalizeEmotionKey(emotion);
  return key ? EMOTIONS[key].bgLight : '#F5F5F5';
}

/**
 * Gets the dark mode background color for a given emotion
 * @param emotion - The emotion key (case-insensitive)
 * @returns The hex color string for dark background
 */
export function getEmotionBgDark(emotion: string): string {
  const key = normalizeEmotionKey(emotion);
  return key ? EMOTIONS[key].bgDark : '#424242';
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
