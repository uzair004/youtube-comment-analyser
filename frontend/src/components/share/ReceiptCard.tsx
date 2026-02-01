'use client';

import React, { forwardRef } from 'react';
import type { Video } from '@/lib/api';
import { getEmotionEmoji, getEmotionLabel, getEmotionColor } from '@/lib/emotions';

export interface ReceiptCardProps {
  video: Video;
  className?: string;
}

// Emotion-based gradient backgrounds
const EMOTION_GRADIENTS: Record<string, string> = {
  JOY: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  LOVE: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  SURPRISE: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  SADNESS: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  ANGER: 'linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%)',
  FEAR: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  FUNNY: 'linear-gradient(135deg, #f5af19 0%, #f12711 100%)',
  EDUCATIONAL: 'linear-gradient(135deg, #3f5efb 0%, #fc466b 100%)',
  INSPIRING: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
  QUESTIONS: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  SUGGESTIONS: 'linear-gradient(135deg, #00b09b 0%, #96c93d 100%)',
  SPAM: 'linear-gradient(135deg, #bdc3c7 0%, #2c3e50 100%)',
};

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
    const gradient = EMOTION_GRADIENTS[video.dominantEmotion] || EMOTION_GRADIENTS.JOY;

    // Get top 3 emotions for breakdown
    const topEmotions = Object.entries(video.emotionScores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([emotion, count]) => ({
        emotion,
        emoji: getEmotionEmoji(emotion),
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }));

    return (
      <div
        ref={ref}
        className={`w-[360px] rounded-3xl overflow-hidden shadow-2xl ${className}`}
        style={{ background: gradient }}
      >
        {/* Main content area */}
        <div className="p-6 text-white">
          {/* Header with video info */}
          <div className="mb-6">
            <h3 className="text-lg font-bold leading-tight line-clamp-2 drop-shadow-sm">
              {video.title}
            </h3>
            <p className="text-white/70 text-sm mt-1 truncate">
              {video.channelTitle}
            </p>
          </div>

          {/* Central emotion display */}
          <div className="text-center py-8">
            <div
              className="text-8xl mb-4 drop-shadow-lg"
              style={{
                filter: 'drop-shadow(0 0 20px rgba(255,255,255,0.3))',
              }}
            >
              {emotionEmoji}
            </div>
            <div className="text-3xl font-bold mb-2 drop-shadow-sm">
              {emotionLabel}
            </div>
            <div className="text-white/80 text-lg">
              {percentage}% of comments
            </div>
          </div>

          {/* Emotion breakdown */}
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mb-4">
            <div className="text-xs uppercase tracking-wider text-white/60 mb-3">
              Emotion Breakdown
            </div>
            <div className="space-y-2">
              {topEmotions.map(({ emotion, emoji, percentage }) => (
                <div key={emotion} className="flex items-center gap-3">
                  <span className="text-xl">{emoji}</span>
                  <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white/80 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium w-10 text-right">
                    {percentage}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Stats row */}
          <div className="flex justify-center gap-6 text-sm text-white/70">
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
              </svg>
              <span>{(video.stats.viewCount / 1000).toFixed(0)}K views</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 13V5a2 2 0 00-2-2H4a2 2 0 00-2 2v8a2 2 0 002 2h3l3 3 3-3h3a2 2 0 002-2zM5 7a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1zm1 3a1 1 0 100 2h3a1 1 0 100-2H6z" clipRule="evenodd"/>
              </svg>
              <span>{video.stats.commentCount} comments</span>
            </div>
          </div>
        </div>

        {/* Footer branding */}
        <div className="bg-black/20 backdrop-blur-sm px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
              <span className="text-xs">📊</span>
            </div>
            <span className="text-white/80 text-sm font-medium">
              YouTube Emotion Analyzer
            </span>
          </div>
          <div className="text-white/50 text-xs">
            youtubeanalyzer.app
          </div>
        </div>
      </div>
    );
  }
);

ReceiptCard.displayName = 'ReceiptCard';

export { ReceiptCard };
