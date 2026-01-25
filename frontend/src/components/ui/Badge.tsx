import React from 'react';
import { getEmotionColor, getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';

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

  // Generate lighter background with opacity
  const bgStyle = {
    backgroundColor: `${color}20`, // 20% opacity
    color: color,
    borderColor: `${color}40`, // 40% opacity for subtle border
  };

  return (
    <span
      className={`
        inline-flex items-center gap-1
        rounded-full
        font-medium
        border
        ${sizeClasses[size]}
        ${className}
      `.trim()}
      style={bgStyle}
    >
      {showEmoji && <span>{emoji}</span>}
      <span>{label}</span>
    </span>
  );
};

export default Badge;
