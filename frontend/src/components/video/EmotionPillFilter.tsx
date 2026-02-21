'use client';

import React from 'react';
import { getEmotionColor, getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';

export interface EmotionPillFilterProps {
  emotions: { key: string; count: number }[];
  activeFilter: string | null;
  onFilter: (emotion: string | null) => void;
  totalCount: number;
}

const EmotionPillFilter: React.FC<EmotionPillFilterProps> = ({
  emotions,
  activeFilter,
  onFilter,
  totalCount,
}) => {
  return (
    <div className="flex flex-wrap gap-2 mb-6 pb-4 border-b border-border">
      {/* All button */}
      <button
        onClick={() => onFilter(null)}
        className={`
          px-4 py-2 rounded-full text-sm font-medium transition-all
          ${activeFilter === null
            ? 'bg-foreground text-background'
            : 'bg-muted text-muted-foreground hover:bg-muted/80'
          }
        `}
      >
        All ({totalCount})
      </button>

      {/* Emotion pills */}
      {emotions.map(({ key, count }) => {
        const color = getEmotionColor(key);
        const emoji = getEmotionEmoji(key);
        const label = getEmotionLabel(key);
        const isActive = activeFilter === key;

        return (
          <button
            key={key}
            onClick={() => onFilter(key)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all"
            style={{
              backgroundColor: isActive
                ? color
                : `color-mix(in srgb, ${color} 15%, transparent)`,
              color: isActive ? 'white' : color,
            }}
          >
            <span>{emoji}</span>
            <span>{label}</span>
            <span
              className={`
                px-1.5 py-0.5 rounded-full text-xs
                ${isActive ? 'bg-white/20' : 'bg-black/10'}
              `}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default EmotionPillFilter;
