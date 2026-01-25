'use client';

import React, { useEffect, useState } from 'react';
import { getEmotionColor, getEmotionEmoji, getEmotionLabel, EMOTION_KEYS } from '@/lib/emotions';

export interface EmotionChartProps {
  emotionScores: Record<string, number>;
  className?: string;
  animated?: boolean;
  showLabels?: boolean;
  maxBars?: number;
}

interface EmotionBar {
  emotion: string;
  percentage: number;
  color: string;
  emoji: string;
  label: string;
}

const EmotionChart: React.FC<EmotionChartProps> = ({
  emotionScores,
  className = '',
  animated = true,
  showLabels = true,
  maxBars = 8,
}) => {
  const [animationProgress, setAnimationProgress] = useState(animated ? 0 : 1);

  // Calculate total and sort emotions by percentage
  const total = Object.values(emotionScores).reduce((sum, count) => sum + count, 0);

  const bars: EmotionBar[] = EMOTION_KEYS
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

  return (
    <div className={`space-y-3 ${className}`}>
      {bars.map((bar) => (
        <div key={bar.emotion} className="group">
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
        </div>
      ))}
    </div>
  );
};

export default EmotionChart;
