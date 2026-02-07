'use client';

import React, { useEffect, useState } from 'react';
import {
  getEmotionColor,
  getEmotionTextColor,
  getEmotionBgLight,
  getEmotionBgDark,
  getEmotionEmoji,
  getEmotionLabel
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
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Check for dark mode preference
    const checkDarkMode = () => {
      setIsDark(
        document.documentElement.classList.contains('dark') ||
        window.matchMedia('(prefers-color-scheme: dark)').matches
      );
    };

    checkDarkMode();

    // Listen for changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', checkDarkMode);

    // Also observe class changes on html element
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      mediaQuery.removeEventListener('change', checkDarkMode);
      observer.disconnect();
    };
  }, []);

  const accentColor = getEmotionColor(emotion);
  const textColor = getEmotionTextColor(emotion);
  const bgLight = getEmotionBgLight(emotion);
  const bgDark = getEmotionBgDark(emotion);
  const emoji = getEmotionEmoji(emotion);
  const label = getEmotionLabel(emotion);

  // Use accessible colors based on theme
  const bgColor = isDark ? bgDark : bgLight;
  const finalTextColor = isDark ? '#FFFFFF' : textColor;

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
        backgroundColor: bgColor,
        color: finalTextColor,
        borderColor: accentColor,
      }}
    >
      {showEmoji && <span>{emoji}</span>}
      <span>{label}</span>
    </span>
  );
};

export default Badge;
