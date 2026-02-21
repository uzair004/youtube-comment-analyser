'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Card, Badge } from '@/components/ui';
import { getEmotionColor, getEmotionEmoji, EmotionKey } from '@/lib/emotions';

// Type for emotion scores
export interface EmotionScores {
  [key: string]: number;
}

// Props for the VideoCard component
export interface VideoCardProps {
  id: string;
  title: string;
  thumbnail: string;
  channel: string;
  viewCount?: number;
  commentCount?: number;
  emotionScores?: EmotionScores;
  dominantEmotion: string;
  highlightComment?: string;
  rank?: number;
  size?: 'default' | 'large';
  className?: string;
}

// Format large numbers for display
function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toLocaleString();
}

// Emotion score bar component
function EmotionScoreBar({
  emotion,
  score,
  maxScore = 100,
}: {
  emotion: string;
  score: number;
  maxScore?: number;
}) {
  const color = getEmotionColor(emotion);
  const emoji = getEmotionEmoji(emotion);
  const percentage = Math.min((score / maxScore) * 100, 100);

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm w-6">{emoji}</span>
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs text-muted-foreground w-8 text-right">{Math.round(score)}%</span>
    </div>
  );
}

// Rank badge component
function RankBadge({ rank }: { rank: number }) {
  const bgColor =
    rank === 1
      ? 'bg-gradient-to-r from-yellow-400 to-yellow-500'
      : rank === 2
      ? 'bg-gradient-to-r from-gray-300 to-gray-400'
      : rank === 3
      ? 'bg-gradient-to-r from-orange-400 to-orange-500'
      : 'bg-black/70';

  return (
    <div
      className={`absolute top-2 left-2 z-10 ${bgColor} text-white px-2.5 py-1 rounded-md text-sm font-bold shadow-lg`}
    >
      #{rank}
    </div>
  );
}

const VideoCard: React.FC<VideoCardProps> = ({
  id,
  title,
  thumbnail,
  channel,
  viewCount,
  commentCount,
  emotionScores,
  dominantEmotion,
  highlightComment,
  rank,
  size = 'default',
  className = '',
}) => {
  const isLarge = size === 'large';
  const dominantEmotionColor = getEmotionColor(dominantEmotion);

  // Get top 3 emotion scores for display
  const topEmotions = emotionScores
    ? Object.entries(emotionScores)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
    : [];

  return (
    <Link href={`/video/${id}`} className={`block ${className}`}>
      <Card
        hover
        className={`group overflow-hidden h-full ${
          isLarge ? 'min-w-[320px] max-w-[400px]' : 'min-w-[280px] max-w-[320px]'
        } flex-shrink-0`}
      >
        {/* Thumbnail */}
        <div className="relative aspect-video bg-muted overflow-hidden">
          {rank && <RankBadge rank={rank} />}
          <Image
            src={thumbnail || `https://i.ytimg.com/vi/${id}/mqdefault.jpg`}
            alt={title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes={isLarge ? '400px' : '320px'}
            loading="lazy"
          />
          {/* Dominant emotion badge overlay */}
          <div className="absolute bottom-2 right-2">
            <Badge emotion={dominantEmotion} size="sm" />
          </div>
          {/* Gradient overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>

        {/* Content */}
        <div className={`${isLarge ? 'p-5' : 'p-4'}`}>
          <h3
            className={`font-semibold text-foreground line-clamp-2 group-hover:text-purple-400 transition-colors ${
              isLarge ? 'text-lg' : 'text-base'
            }`}
          >
            {title}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">{channel}</p>

          {/* View count and comment count */}
          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            {viewCount !== undefined && (
              <span className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
                {formatNumber(viewCount)}
              </span>
            )}
            {commentCount !== undefined && (
              <span className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
                {formatNumber(commentCount)}
              </span>
            )}
          </div>

          {/* Emotion score bars for large cards */}
          {isLarge && topEmotions.length > 0 && (
            <div className="mt-4 space-y-2">
              {topEmotions.map(([emotion, score]) => (
                <EmotionScoreBar key={emotion} emotion={emotion} score={score} />
              ))}
            </div>
          )}

          {/* Highlight comment preview for large cards */}
          {isLarge && highlightComment && (
            <div className="mt-4 p-3 bg-muted rounded-lg border-l-4" style={{ borderColor: dominantEmotionColor }}>
              <p className="text-sm text-muted-foreground line-clamp-2 italic">"{highlightComment}"</p>
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
};

export default VideoCard;

// Export skeleton component for loading states
export function VideoCardSkeleton({ size = 'default' }: { size?: 'default' | 'large' }) {
  const isLarge = size === 'large';

  return (
    <div
      className={`${
        isLarge ? 'min-w-[320px] max-w-[400px]' : 'min-w-[280px] max-w-[320px]'
      } flex-shrink-0 bg-card rounded-xl shadow-md overflow-hidden`}
    >
      <div className="aspect-video w-full bg-muted animate-pulse" />
      <div className={`${isLarge ? 'p-5' : 'p-4'} space-y-3`}>
        <div className="h-4 bg-muted rounded animate-pulse w-full" />
        <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
        <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
        {isLarge && (
          <>
            <div className="space-y-2 mt-4">
              <div className="h-2 bg-muted rounded animate-pulse w-full" />
              <div className="h-2 bg-muted rounded animate-pulse w-4/5" />
              <div className="h-2 bg-muted rounded animate-pulse w-3/5" />
            </div>
            <div className="h-16 bg-muted rounded-lg animate-pulse mt-4" />
          </>
        )}
      </div>
    </div>
  );
}
