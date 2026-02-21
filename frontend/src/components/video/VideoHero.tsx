'use client';

import React from 'react';
import { Video, formatCount, formatDate } from '@/lib/api';
import { getEmotionColor, getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';
import { ShareMenu, DownloadDropdown } from '@/components/share';
import { Eye, ThumbsUp, MessageCircle } from 'lucide-react';

export interface VideoHeroProps {
  video: Video;
}

const VideoHero: React.FC<VideoHeroProps> = ({ video }) => {
  const dominantColor = getEmotionColor(video.dominantEmotion);
  const dominantEmoji = getEmotionEmoji(video.dominantEmotion);
  const dominantLabel = getEmotionLabel(video.dominantEmotion);

  const total = Object.values(video.emotionScores).reduce((sum, count) => sum + count, 0);
  const dominantPercentage = total > 0
    ? ((video.emotionScores[video.dominantEmotion] / total) * 100).toFixed(1)
    : '0';

  return (
    <section className="relative rounded-2xl mt-6">
      {/* Tinted background using dominant emotion color */}
      <div
        className="absolute inset-0 rounded-2xl"
        style={{
          background: `linear-gradient(135deg, color-mix(in srgb, ${dominantColor} 15%, var(--background)) 0%, var(--background) 100%)`,
        }}
      />

      <div className="relative grid md:grid-cols-2 gap-8 p-8 items-center">
        {/* Left: Video thumbnail */}
        <div className="relative aspect-video rounded-xl overflow-hidden shadow-2xl">
          <img
            src={video.thumbnailUrl}
            alt={video.title}
            className="w-full h-full object-cover"
          />
          <a
            href={`https://youtube.com/watch?v=${video.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity"
          >
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </a>
        </div>

        {/* Right: Dominant emotion + video info + share controls */}
        <div>
          {/* Dominant emotion - most visually prominent */}
          <div className="text-center mb-6">
            <span className="text-7xl">{dominantEmoji}</span>
            <h2
              className="text-3xl font-bold mt-3"
              style={{ color: dominantColor }}
            >
              Predominantly {dominantLabel}
            </h2>
            <p className="text-muted-foreground mt-1">
              {dominantPercentage}% of comments
            </p>
          </div>

          {/* Video metadata */}
          <h1 className="text-xl font-bold text-foreground line-clamp-2 mb-3">
            {video.title}
          </h1>

          <a
            href={`https://youtube.com/channel/${video.channelId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary-500 transition-colors mb-4"
          >
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center text-sm font-bold">
              {video.channelTitle.charAt(0)}
            </div>
            <span className="font-medium">{video.channelTitle}</span>
          </a>

          {/* Stats row */}
          <div className="flex flex-wrap gap-4 mb-4">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Eye className="w-4 h-4" />
              <span className="font-semibold text-sm">{formatCount(video.stats.viewCount)}</span>
              <span className="text-xs">views</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <ThumbsUp className="w-4 h-4" />
              <span className="font-semibold text-sm">{formatCount(video.stats.likeCount)}</span>
              <span className="text-xs">likes</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <MessageCircle className="w-4 h-4" />
              <span className="font-semibold text-sm">{formatCount(video.stats.commentCount)}</span>
              <span className="text-xs">comments</span>
            </div>
          </div>

          {/* Analyzed date */}
          <p className="text-sm text-muted-foreground mb-4">
            Analyzed on {formatDate(video.analyzedAt)}
          </p>

          {/* Share & download controls */}
          <div className="flex flex-wrap items-center gap-2">
            <ShareMenu video={video} />
            <DownloadDropdown video={video} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default VideoHero;
