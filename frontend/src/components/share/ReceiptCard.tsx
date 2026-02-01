'use client';

import React, { forwardRef } from 'react';
import type { Video } from '@/lib/api';
import { getEmotionEmoji, getEmotionLabel, getEmotionColor } from '@/lib/emotions';

export interface ReceiptCardProps {
  video: Video;
  className?: string;
}

const ReceiptCard = forwardRef<HTMLDivElement, ReceiptCardProps>(
  ({ video, className = '' }, ref) => {
    // Calculate percentage for dominant emotion
    const total = Object.values(video.emotionScores).reduce((a, b) => a + b, 0);
    const percentage =
      total > 0
        ? ((video.emotionScores[video.dominantEmotion] / total) * 100).toFixed(0)
        : '0';

    const emotionEmoji = getEmotionEmoji(video.dominantEmotion);
    const emotionLabel = getEmotionLabel(video.dominantEmotion);
    const emotionColor = getEmotionColor(video.dominantEmotion);

    // Current date formatted as receipt style
    const currentDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

    return (
      <div
        ref={ref}
        className={`
          w-[320px]
          bg-[#fefefe]
          font-mono
          text-gray-900
          p-4
          relative
          overflow-hidden
          ${className}
        `.trim()}
        style={{
          backgroundImage:
            'repeating-linear-gradient(transparent, transparent 23px, #e5e5e5 23px, #e5e5e5 24px)',
        }}
      >
        {/* Header */}
        <div className="text-center mb-3">
          <div className="text-xs tracking-widest font-bold">
            *** EMOTION RECEIPT ***
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5">
            YouTube Comment Analyzer
          </div>
        </div>

        {/* Dashed separator */}
        <div className="border-t border-dashed border-gray-400 my-3" />

        {/* Video info */}
        <div className="mb-3">
          <div className="text-sm font-bold truncate" title={video.title}>
            {video.title}
          </div>
          <div className="text-xs text-gray-500 truncate" title={video.channelTitle}>
            {video.channelTitle}
          </div>
        </div>

        {/* Dashed separator */}
        <div className="border-t border-dashed border-gray-400 my-3" />

        {/* Main emotion display - THE ONE INSIGHT */}
        <div
          className="py-4 px-3 rounded text-center my-3"
          style={{
            backgroundColor: `${emotionColor}26`, // 15% opacity (26 in hex)
          }}
        >
          <div className="text-5xl mb-2">{emotionEmoji}</div>
          <div
            className="text-lg font-bold mb-1"
            style={{ color: emotionColor }}
          >
            Viewers felt {emotionLabel}
          </div>
          <div className="text-sm text-gray-600">
            {percentage}% of comments
          </div>
        </div>

        {/* Dashed separator */}
        <div className="border-t border-dashed border-gray-400 my-3" />

        {/* Footer */}
        <div className="text-center text-[10px] text-gray-500">
          <div>{currentDate}</div>
          <div className="mt-1">youtubeanalyzer.app</div>
        </div>

        {/* Decorative torn edge at bottom */}
        <div
          className="absolute bottom-0 left-0 right-0 h-3"
          style={{
            backgroundImage: `repeating-linear-gradient(
              135deg,
              transparent,
              transparent 5px,
              #fefefe 5px,
              #fefefe 10px
            )`,
          }}
        />
      </div>
    );
  }
);

ReceiptCard.displayName = 'ReceiptCard';

export { ReceiptCard };
