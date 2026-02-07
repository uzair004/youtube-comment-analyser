'use client';

import React, { useEffect, useState } from 'react';
import {
  getEmotionColor,
  getEmotionEmoji,
  getEmotionLabel,
  EMOTION_KEYS,
  EMOTION_GROUPS,
  EMOTION_GROUP_KEYS,
  groupEmotionScores,
  type EmotionGroupKey,
  type GroupedScore,
} from '@/lib/emotions';

export interface EmotionChartProps {
  emotionScores: Record<string, number>;
  className?: string;
  animated?: boolean;
  showLabels?: boolean;
  maxBars?: number;
  simplified?: boolean;
}

interface EmotionBar {
  emotion: string;
  percentage: number;
  color: string;
  emoji: string;
  label: string;
}

interface GroupedBar extends GroupedScore {
  key: EmotionGroupKey;
  percentage: number;
}

const EmotionChart: React.FC<EmotionChartProps> = ({
  emotionScores,
  className = '',
  animated = true,
  showLabels = true,
  maxBars = 8,
  simplified = true,
}) => {
  const [animationProgress, setAnimationProgress] = useState(animated ? 0 : 1);
  const [expanded, setExpanded] = useState(false);

  // Calculate total
  const total = Object.values(emotionScores).reduce((sum, count) => sum + count, 0);

  // Determine if we show grouped or detailed view
  const showGrouped = simplified && !expanded;

  // Calculate grouped scores
  const groupedScores = groupEmotionScores(emotionScores);
  const groupedBars: GroupedBar[] = EMOTION_GROUP_KEYS
    .map((groupKey) => ({
      key: groupKey,
      ...groupedScores[groupKey],
      percentage: total > 0 ? (groupedScores[groupKey].score / total) * 100 : 0,
    }))
    .filter((g) => g.percentage > 0)
    .sort((a, b) => b.percentage - a.percentage);

  // Detailed bars (existing logic)
  const detailedBars: EmotionBar[] = EMOTION_KEYS
    .filter((emotion) => emotionScores[emotion] !== undefined && emotionScores[emotion] > 0)
    .map((emotion) => ({
      emotion,
      percentage: total > 0 ? (emotionScores[emotion] / total) * 100 : 0,
      color: getEmotionColor(emotion),
      emoji: getEmotionEmoji(emotion),
      label: getEmotionLabel(emotion),
    }))
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, maxBars);

  const bars = showGrouped ? groupedBars : detailedBars;

  // Animation effect
  useEffect(() => {
    if (!animated) {
      setAnimationProgress(1);
      return;
    }

    const duration = 800;
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Easing function for smooth animation
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimationProgress(eased);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [animated, emotionScores]);

  if (bars.length === 0) {
    return (
      <div className={`text-center py-8 text-gray-500 ${className}`}>
        No emotion data available
      </div>
    );
  }

  const maxPercentage = Math.max(...bars.map((b) => b.percentage));
  const emotionCount = EMOTION_KEYS.filter(e => emotionScores[e] > 0).length;

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Toggle button for simplified mode */}
      {simplified && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-1"
        >
          {expanded ? (
            <>
              <span>Show simplified view</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            </>
          ) : (
            <>
              <span>Show all {emotionCount} emotions</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </>
          )}
        </button>
      )}

      {/* Render bars */}
      {bars.map((bar) => (
        <div key={'key' in bar ? bar.key : bar.emotion} className="group">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="text-lg" role="img" aria-label={bar.label}>
                {bar.emoji}
              </span>
              {showLabels && (
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {bar.label}
                </span>
              )}
            </div>
            <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              {bar.percentage.toFixed(1)}%
            </span>
          </div>
          <div className="relative h-6 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${(bar.percentage / maxPercentage) * 100 * animationProgress}%`,
                backgroundColor: bar.color,
                minWidth: bar.percentage > 0 ? '8px' : '0',
              }}
            />
            {/* Hover effect overlay */}
            <div
              className="absolute inset-y-0 left-0 rounded-full opacity-0 group-hover:opacity-20 transition-opacity"
              style={{
                width: `${(bar.percentage / maxPercentage) * 100}%`,
                backgroundColor: bar.color,
              }}
            />
          </div>
          {/* Show breakdown on hover for grouped bars */}
          {'breakdown' in bar && bar.breakdown.length > 1 && (
            <div className="mt-1 pl-8 text-xs text-gray-500 dark:text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
              {bar.breakdown.map((b) => (
                <span key={b.emotion} className="mr-2">
                  {b.emoji} {b.label}: {((b.score / total) * 100).toFixed(1)}%
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default EmotionChart;
