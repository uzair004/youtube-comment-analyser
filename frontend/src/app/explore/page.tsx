'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronRight, ArrowRight } from 'lucide-react';
import { Container } from '@/components/layout';
import VideoCard, { VideoCardSkeleton } from '@/components/video/VideoCard';
import { EmptyState } from '@/components/ui/empty-state';
import {
  EMOTIONS,
  LEADERBOARD_EMOTIONS,
  getEmotionColor,
  getEmotionEmoji,
  getLeaderboardLabel,
  EmotionKey,
} from '@/lib/emotions';

// Type for API response
interface LeaderboardVideo {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  channelName: string;
  dominantEmotion: string;
  emotionScore: number;
  emotionScores?: Record<string, number>;
  viewCount?: number;
  commentCount?: number;
}

// API response for /api/leaderboard (all categories)
interface AllLeaderboardResponse {
  success: boolean;
  data: {
    categories: Array<{
      emotion: string;
      title: string;
      description: string;
      emoji: string;
      color: string;
      videos: Array<{
        youtubeId: string;
        title: string;
        thumbnailUrl: string;
        channelName: string;
        dominantEmotion: string;
        emotionScores: Record<string, number>;
        viewCount: number;
        totalComments: number;
      }>;
    }>;
  };
}

// API response for /api/leaderboard/:emotion
interface EmotionLeaderboardResponse {
  success: boolean;
  data: {
    emotion: string;
    videos: Array<{
      youtubeId: string;
      title: string;
      thumbnailUrl: string;
      channelName: string;
      dominantEmotion: string;
      emotionScores: Record<string, number>;
      viewCount: number;
      totalComments: number;
    }>;
  };
}

type ActiveFilter = EmotionKey | 'ALL';

// "All" pill component
function AllTab({
  isActive,
  onClick,
}: {
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-4 py-2.5 rounded-full whitespace-nowrap font-medium
        transition-all duration-200 text-sm touch-target
        ${
          isActive
            ? 'text-white shadow-lg scale-105 bg-gradient-to-r from-purple-500 to-pink-500'
            : 'bg-card text-muted-foreground hover:bg-muted border border-border hover:border-border'
        }
      `}
      style={
        isActive
          ? { boxShadow: '0 4px 14px color-mix(in srgb, #a855f7 40%, transparent)' }
          : undefined
      }
    >
      <span className="text-base">🌟</span>
      <span>All</span>
    </button>
  );
}

// Tab button component
function EmotionTab({
  emotion,
  isActive,
  onClick,
}: {
  emotion: EmotionKey;
  isActive: boolean;
  onClick: () => void;
}) {
  const color = getEmotionColor(emotion);
  const emoji = getEmotionEmoji(emotion);
  const label = getLeaderboardLabel(emotion);

  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-4 py-2.5 rounded-full whitespace-nowrap font-medium
        transition-all duration-200 text-sm touch-target
        ${
          isActive
            ? 'text-white shadow-lg scale-105'
            : 'bg-card text-muted-foreground hover:bg-muted border border-border hover:border-border'
        }
      `}
      style={
        isActive
          ? { backgroundColor: color, boxShadow: `0 4px 14px color-mix(in srgb, ${color} 40%, transparent)` }
          : undefined
      }
    >
      <span className="text-base">{emoji}</span>
      <span>{label}</span>
    </button>
  );
}

// Tab bar with horizontal scrolling
function EmotionTabBar({
  activeEmotion,
  onEmotionChange,
}: {
  activeEmotion: ActiveFilter;
  onEmotionChange: (emotion: ActiveFilter) => void;
}) {
  return (
    <div className="relative">
      {/* Gradient fade on edges */}
      <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

      {/* Scrollable tab container */}
      <div
        className="flex gap-3 overflow-x-auto pb-4 px-4 -mx-4 scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        <AllTab
          isActive={activeEmotion === 'ALL'}
          onClick={() => onEmotionChange('ALL')}
        />
        {LEADERBOARD_EMOTIONS.map((emotion) => (
          <EmotionTab
            key={emotion}
            emotion={emotion}
            isActive={activeEmotion === emotion}
            onClick={() => onEmotionChange(emotion)}
          />
        ))}
      </div>
    </div>
  );
}

// Video grid component
function VideoGrid({
  videos,
  isLoading,
}: {
  videos: LeaderboardVideo[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <VideoCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <EmptyState
        icon={<span className="text-5xl">🎬</span>}
        title="No videos yet"
        description="Be the first to analyze a video in this category!"
        action={{ label: 'Analyze a Video', href: '/' }}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {videos.map((video, index) => (
        <VideoCard
          key={video.videoId}
          id={video.videoId}
          title={video.title}
          thumbnail={video.thumbnailUrl}
          channel={video.channelName}
          viewCount={video.viewCount}
          commentCount={video.commentCount}
          dominantEmotion={video.dominantEmotion}
          emotionScores={video.emotionScores}
          rank={index < 3 ? index + 1 : undefined}
        />
      ))}
    </div>
  );
}

export default function ExplorePage() {
  const [activeEmotion, setActiveEmotion] = useState<ActiveFilter>('ALL');
  const [videos, setVideos] = useState<LeaderboardVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cache for loaded emotions to prevent flickering on tab switch
  const cacheRef = React.useRef<Record<string, LeaderboardVideo[]>>({});

  // Fetch leaderboard data when active emotion changes
  useEffect(() => {
    let isMounted = true;

    async function fetchLeaderboard() {
      const cacheKey = activeEmotion;

      // Check cache first - if we have data, show it immediately
      if (cacheRef.current[cacheKey]) {
        setVideos(cacheRef.current[cacheKey]);
        setIsLoading(false);
        return;
      }

      // Only show loading skeletons on initial load, not on tab switches
      if (isInitialLoad) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api';

        let newVideos: LeaderboardVideo[] = [];

        if (activeEmotion === 'ALL') {
          // Fetch all categories and merge top videos from each
          const response = await fetch(`${apiUrl}/leaderboard`);
          if (!response.ok) throw new Error('Failed to fetch leaderboard');

          const data: AllLeaderboardResponse = await response.json();
          const categories = data.data?.categories || [];

          // Collect top videos from each category, interleave for variety
          const allVideos: LeaderboardVideo[] = [];
          categories.forEach((cat) => {
            (cat.videos || []).forEach((v) => {
              allVideos.push({
                videoId: v.youtubeId,
                title: v.title,
                thumbnailUrl: v.thumbnailUrl,
                channelName: v.channelName,
                dominantEmotion: v.dominantEmotion,
                emotionScore: v.emotionScores?.[v.dominantEmotion] || 0,
                emotionScores: v.emotionScores,
                viewCount: v.viewCount,
                commentCount: v.totalComments,
              });
            });
          });

          // Deduplicate by videoId (a video may appear in multiple categories)
          const seen = new Set<string>();
          newVideos = allVideos.filter((v) => {
            if (seen.has(v.videoId)) return false;
            seen.add(v.videoId);
            return true;
          });

          // Sort by emotion score descending for "best of all emotions" ranking
          newVideos.sort((a, b) => (b.emotionScore || 0) - (a.emotionScore || 0));
        } else {
          // Fetch specific emotion via /api/leaderboard/:emotion
          const response = await fetch(`${apiUrl}/leaderboard/${activeEmotion.toLowerCase()}`);
          if (!response.ok) throw new Error('Failed to fetch leaderboard');

          const data: EmotionLeaderboardResponse = await response.json();
          const videos = data.data?.videos || [];

          newVideos = videos.map((v) => ({
            videoId: v.youtubeId,
            title: v.title,
            thumbnailUrl: v.thumbnailUrl,
            channelName: v.channelName,
            dominantEmotion: v.dominantEmotion,
            emotionScore: v.emotionScores?.[v.dominantEmotion] || 0,
            emotionScores: v.emotionScores,
            viewCount: v.viewCount,
            commentCount: v.totalComments,
          }));
        }

        // Only update if component is still mounted
        if (isMounted) {
          cacheRef.current[cacheKey] = newVideos;
          setVideos(newVideos);
        }
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        if (isMounted) {
          setError('Failed to load videos. Please try again.');
          setVideos([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setIsInitialLoad(false);
        }
      }
    }

    fetchLeaderboard();

    return () => {
      isMounted = false;
    };
  }, [activeEmotion, isInitialLoad]);

  // Compute display data based on active emotion
  const isAll = activeEmotion === 'ALL';
  const activeColor = isAll ? '#a855f7' : getEmotionColor(activeEmotion);
  const activeLabel = isAll ? 'All' : EMOTIONS[activeEmotion].leaderboardLabel;
  const activeEmoji = isAll ? '🌟' : EMOTIONS[activeEmotion].emoji;
  const activeSentimentLabel = isAll
    ? 'all emotion categories'
    : EMOTIONS[activeEmotion].label.toLowerCase() + ' sentiment';

  return (
    <>
      {/* Hero section with smooth color transition */}
      <section className="py-12 lg:py-16 relative overflow-visible">
        {/* Background with smooth transition */}
        <div
          className="absolute inset-0 transition-opacity duration-300 ease-in-out"
          style={{
            background: isAll
              ? 'linear-gradient(135deg, color-mix(in srgb, #a855f7 10%, transparent) 0%, color-mix(in srgb, #ec4899 5%, transparent) 100%)'
              : `linear-gradient(135deg, color-mix(in srgb, ${activeColor} 10%, transparent) 0%, color-mix(in srgb, ${activeColor} 5%, transparent) 100%)`,
          }}
        />
        <Container className="relative z-10">
          <div className="text-center mb-8">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              Explore{' '}
              {isAll ? (
                <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  All
                </span>
              ) : (
                <span
                  className="transition-colors duration-300"
                  style={{ color: activeColor }}
                >
                  {activeLabel}
                </span>
              )}{' '}
              Videos
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Discover YouTube videos ranked by their comment sentiment. Find the most emotional,
              educational, or entertaining content.
            </p>
          </div>

          {/* Emotion tabs */}
          <EmotionTabBar
            activeEmotion={activeEmotion}
            onEmotionChange={setActiveEmotion}
          />
        </Container>
      </section>

      {/* Video grid section */}
      <section className="py-12">
        <Container>
          {/* Section header with link to dedicated page */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-3xl">{activeEmoji}</span>
                <h2 className="text-2xl font-bold text-foreground">{activeLabel}</h2>
              </div>
              <p className="text-muted-foreground mt-1">
                Top videos ranked by {activeSentimentLabel}
              </p>
            </div>
            {!isAll && (
              <Link
                href={`/explore/${activeEmotion.toLowerCase()}`}
                className="flex items-center gap-2 text-purple-400 hover:text-purple-300 font-medium transition-colors"
              >
                View all
                <ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {/* Error state */}
          {error && (
            <div className="text-center py-8 bg-red-900/20 rounded-xl mb-6">
              <p className="text-red-400">{error}</p>
              <button
                onClick={() => {
                  // Reset cache for current emotion and re-trigger fetch
                  delete cacheRef.current[activeEmotion];
                  setIsInitialLoad(true);
                }}
                className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Retry
              </button>
            </div>
          )}

          {/* Video grid */}
          <VideoGrid videos={videos} isLoading={isLoading} />
        </Container>
      </section>

      {/* Browse by category section */}
      <section className="py-12 bg-card">
        <Container>
          <h2 className="text-2xl font-bold text-foreground mb-8 text-center">
            Browse by Category
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {LEADERBOARD_EMOTIONS.map((emotion) => {
              const data = EMOTIONS[emotion];
              return (
                <Link
                  key={emotion}
                  href={`/explore/${emotion.toLowerCase()}`}
                  className="group flex flex-col items-center p-6 bg-muted hover:bg-card rounded-xl border-2 border-transparent hover:border-border transition-all duration-200 hover:shadow-lg"
                >
                  <span className="text-4xl mb-3 group-hover:scale-110 transition-transform duration-200">
                    {data.emoji}
                  </span>
                  <span className="font-medium text-foreground text-sm text-center">
                    {data.leaderboardLabel}
                  </span>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>
    </>
  );
}
