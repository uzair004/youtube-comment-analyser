/**
 * Shared emotion constants and utilities for YouTube comment analysis
 *
 * CSS custom properties in globals.css are the single source of truth for emotion colors.
 * This file references them via cssVar names and provides utilities to access colors
 * as CSS var() references, Tailwind classes, or computed hex values.
 */

/**
 * Emotion metadata with CSS variable references
 *
 * Each emotion has:
 * - cssVar: CSS custom property name (defined in globals.css)
 * - tailwindBg: Tailwind background class
 * - tailwindText: Tailwind text class
 * - emoji: Display emoji
 * - label: Human-readable label
 * - leaderboardLabel: Label for leaderboard display
 */
export const EMOTIONS = {
  JOY: {
    cssVar: '--color-emotion-joy',
    tailwindBg: 'bg-emotion-joy',
    tailwindText: 'text-emotion-joy',
    emoji: '😊',
    label: 'Joy',
    leaderboardLabel: 'Most Joyful',
  },
  LOVE: {
    cssVar: '--color-emotion-love',
    tailwindBg: 'bg-emotion-love',
    tailwindText: 'text-emotion-love',
    emoji: '❤️',
    label: 'Love',
    leaderboardLabel: 'Most Loved',
  },
  SURPRISE: {
    cssVar: '--color-emotion-surprise',
    tailwindBg: 'bg-emotion-surprise',
    tailwindText: 'text-emotion-surprise',
    emoji: '😮',
    label: 'Surprise',
    leaderboardLabel: 'Most Surprising',
  },
  SADNESS: {
    cssVar: '--color-emotion-sadness',
    tailwindBg: 'bg-emotion-sadness',
    tailwindText: 'text-emotion-sadness',
    emoji: '😢',
    label: 'Sadness',
    leaderboardLabel: 'Most Heartfelt',
  },
  ANGER: {
    cssVar: '--color-emotion-anger',
    tailwindBg: 'bg-emotion-anger',
    tailwindText: 'text-emotion-anger',
    emoji: '😠',
    label: 'Anger',
    leaderboardLabel: 'Most Controversial',
  },
  FEAR: {
    cssVar: '--color-emotion-fear',
    tailwindBg: 'bg-emotion-fear',
    tailwindText: 'text-emotion-fear',
    emoji: '😨',
    label: 'Fear',
    leaderboardLabel: 'Most Concerning',
  },
  FUNNY: {
    cssVar: '--color-emotion-funny',
    tailwindBg: 'bg-emotion-funny',
    tailwindText: 'text-emotion-funny',
    emoji: '😂',
    label: 'Funny',
    leaderboardLabel: 'Funniest',
  },
  EDUCATIONAL: {
    cssVar: '--color-emotion-educational',
    tailwindBg: 'bg-emotion-educational',
    tailwindText: 'text-emotion-educational',
    emoji: '📚',
    label: 'Educational',
    leaderboardLabel: 'Most Educational',
  },
  INSPIRING: {
    cssVar: '--color-emotion-inspiring',
    tailwindBg: 'bg-emotion-inspiring',
    tailwindText: 'text-emotion-inspiring',
    emoji: '✨',
    label: 'Inspiring',
    leaderboardLabel: 'Most Inspiring',
  },
  QUESTIONS: {
    cssVar: '--color-emotion-questions',
    tailwindBg: 'bg-emotion-questions',
    tailwindText: 'text-emotion-questions',
    emoji: '❓',
    label: 'Questions',
    leaderboardLabel: 'Q&A Heavy',
  },
  SUGGESTIONS: {
    cssVar: '--color-emotion-suggestions',
    tailwindBg: 'bg-emotion-suggestions',
    tailwindText: 'text-emotion-suggestions',
    emoji: '💡',
    label: 'Suggestions',
    leaderboardLabel: 'Most Feedback',
  },
  SPAM: {
    cssVar: '--color-emotion-spam',
    tailwindBg: 'bg-emotion-spam',
    tailwindText: 'text-emotion-spam',
    emoji: '🚫',
    label: 'Spam',
    leaderboardLabel: 'Spam',
  },
} as const;

/**
 * Fallback hex values for server-side rendering (OG images, chart SSR).
 * These mirror the CSS custom property values in globals.css exactly.
 * If you change a color in globals.css, update the matching value here.
 */
const FALLBACK_HEX: Record<EmotionKey, string> = {
  JOY: '#66BB6A',
  LOVE: '#F06292',
  SURPRISE: '#FFB74D',
  SADNESS: '#64B5F6',
  ANGER: '#EF5350',
  FEAR: '#CE93D8',
  FUNNY: '#FFD54F',
  EDUCATIONAL: '#90A4AE',
  INSPIRING: '#4DD0E1',
  QUESTIONS: '#7986CB',
  SUGGESTIONS: '#4DB6AC',
  SPAM: '#BDBDBD',
};

/**
 * Type representing the structure of an emotion entry
 */
export type Emotion = {
  cssVar: string;
  tailwindBg: string;
  tailwindText: string;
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
    color: 'var(--color-emotion-joy)',
    description: 'Happy, appreciative, and uplifting reactions',
  },
  INFORMATIVE: {
    emotions: ['EDUCATIONAL', 'QUESTIONS', 'SUGGESTIONS'],
    label: 'Informative',
    emoji: '📚',
    color: 'var(--color-emotion-educational)',
    description: 'Questions, answers, and helpful feedback',
  },
  NEGATIVE: {
    emotions: ['ANGER', 'SADNESS', 'FEAR'],
    label: 'Critical',
    emoji: '😔',
    color: 'var(--color-emotion-anger)',
    description: 'Concerns, frustrations, and criticism',
  },
  SURPRISING: {
    emotions: ['SURPRISE'],
    label: 'Surprising',
    emoji: '😮',
    color: 'var(--color-emotion-surprise)',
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
          color: getEmotionColor(emotion),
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
export function normalizeEmotionKey(emotion: string): EmotionKey | null {
  const normalized = emotion.toUpperCase() as EmotionKey;
  return normalized in EMOTIONS ? normalized : null;
}

/**
 * Gets the CSS variable reference for an emotion color.
 * Returns a string like 'var(--color-emotion-joy)' for use in style props.
 * @param emotion - The emotion key (case-insensitive)
 */
export function getEmotionColor(emotion: string): string {
  const key = normalizeEmotionKey(emotion);
  return key ? `var(${EMOTIONS[key].cssVar})` : DEFAULT_COLOR;
}

/**
 * Gets the computed hex color for an emotion (client-side).
 * Falls back to FALLBACK_HEX on server or for unknown emotions.
 * Use this ONLY for chart libraries that require hex strings.
 * For all other uses, prefer CSS classes (tailwindBg/tailwindText) or var(cssVar).
 */
export function getEmotionColorHex(emotion: string): string {
  const key = normalizeEmotionKey(emotion);
  if (!key) return DEFAULT_COLOR;
  if (typeof window === 'undefined') return FALLBACK_HEX[key];
  return getComputedStyle(document.documentElement)
    .getPropertyValue(EMOTIONS[key].cssVar)
    .trim() || FALLBACK_HEX[key];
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
