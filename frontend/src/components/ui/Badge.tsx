'use client';

import React from 'react';
import {
  getEmotionColor,
  getEmotionEmoji,
  getEmotionLabel,
} from '@/lib/emotions';

export type BadgeSize = 'sm' | 'md';

export interface BadgeProps {
  emotion: string;
  size?: BadgeSize;
  showEmoji?: boolean;
  className?: string;
}

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-3 py-1 text-sm',
};

const Badge: React.FC<BadgeProps> = ({
  emotion,
  size = 'md',
  showEmoji = true,
  className = '',
}) => {
  const color = getEmotionColor(emotion);
  const emoji = getEmotionEmoji(emotion);
  const label = getEmotionLabel(emotion);

  return (
    <span
      className={`
        inline-flex items-center gap-1
        rounded-full
        font-semibold
        border
        transition-colors duration-200
        ${sizeClasses[size]}
        ${className}
      `.trim()}
      style={{
        backgroundColor: `color-mix(in srgb, ${color} 20%, transparent)`,
        color: color,
        borderColor: color,
      }}
    >
      {showEmoji && <span>{emoji}</span>}
      <span>{label}</span>
    </span>
  );
};

export default Badge;
