'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Header, Footer, Container } from '@/components/layout';
import VideoCard, { VideoCardSkeleton } from '@/components/video/VideoCard';
import {
  EMOTIONS,
  LEADERBOARD_EMOTIONS,
  getEmotionColor,
  getEmotionEmoji,
  getLeaderboardLabel,
  Emotion,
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
  highlightComment?: string;
}

interface LeaderboardResponse {
  emotion: string;
  videos: LeaderboardVideo[];
  hasMore: boolean;
  nextCursor?: string;
}

// Props for the client component
interface EmotionLeaderboardClientProps {
  emotionKey: EmotionKey;
  emotionData: Emotion;
}

// Category chip for navigation between emotions
function CategoryChip({
  emotion,
  isActive,
}: {
  emotion: EmotionKey;
  isActive: boolean;
}) {
  const data = EMOTIONS[emotion];
  const color = getEmotionColor(emotion);

  return (
    <Link
      href={`/explore/${emotion.toLowerCase()}`}
      className={`
        flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap font-medium
        transition-all duration-200 text-sm
        ${
          isActive
            ? 'text-white shadow-lg'
            : 'bg-card text-muted-foreground hover:bg-muted border border-border'
        }
      `}
      style={
        isActive
          ? { backgroundColor: color, boxShadow: `0 4px 14px color-mix(in srgb, ${color} 40%, transparent)` }
          : undefined
      }
    >
      <span className="text-base">{data.emoji}</span>
      <span className="hidden sm:inline">{data.leaderboardLabel}</span>
    </Link>
  );
}

// Category navigation bar
function CategoryNav({ activeEmotion }: { activeEmotion: EmotionKey }) {
  return (
    <div className="relative">
      <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-card to-transparent z-10 pointer-events-none md:hidden" />
      <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-card to-transparent z-10 pointer-events-none md:hidden" />

      <div
        className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {LEADERBOARD_EMOTIONS.map((emotion) => (
          <CategoryChip
            key={emotion}
            emotion={emotion}
            isActive={activeEmotion === emotion}
          />
        ))}
      </div>
    </div>
  );
}

// Infinite scroll video grid
function InfiniteVideoGrid({
  videos,
  isLoading,
  hasMore,
  onLoadMore,
  size,
}: {
  videos: LeaderboardVideo[];
  isLoading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  size: 'default' | 'large';
}) {
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Set up intersection observer for infinite scroll
  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          onLoadMore();
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [hasMore, isLoading, onLoadMore]);

  if (videos.length === 0 && !isLoading) {
    return (
      <div className="text-center py-16 bg-card rounded-2xl">
        <div className="text-6xl mb-4">🎬</div>
        <h3 className="text-xl font-semibold text-foreground mb-2">No videos yet</h3>
        <p className="text-muted-foreground mb-6">
          Be the first to analyze a video in this category!
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full font-medium hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
        >
          Analyze a Video
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </Link>
      </div>
    );
  }

  return (
    <>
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
            highlightComment={video.highlightComment}
            rank={index < 3 ? index + 1 : undefined}
            size={size}
          />
        ))}

        {/* Loading skeletons */}
        {isLoading &&
          [...Array(6)].map((_, i) => (
            <VideoCardSkeleton key={`skeleton-${i}`} size={size} />
          ))}
      </div>

      {/* Load more trigger */}
      {hasMore && !isLoading && (
        <div ref={loadMoreRef} className="h-20 flex items-center justify-center">
          <button
            onClick={onLoadMore}
            className="px-6 py-3 bg-card border border-border rounded-full text-muted-foreground hover:bg-muted hover:border-border transition-all duration-200 font-medium"
          >
            Load more videos
          </button>
        </div>
      )}

      {/* End of list indicator */}
      {!hasMore && videos.length > 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <p>You've reached the end of the list</p>
        </div>
      )}
    </>
  );
}

export default function EmotionLeaderboardClient({
  emotionKey,
  emotionData,
}: EmotionLeaderboardClientProps) {
  const [videos, setVideos] = useState<LeaderboardVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch leaderboard data
  const fetchVideos = useCallback(
    async (loadMore = false) => {
      if (loadMore && !hasMore) return;

      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          emotion: emotionKey.toLowerCase(),
          limit: '12',
        });

        if (loadMore && cursor) {
          params.append('cursor', cursor);
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api';
        const response = await fetch(`${apiUrl}/leaderboard?${params}`);

        if (!response.ok) {
          throw new Error('Failed to fetch leaderboard');
        }

        const data: LeaderboardResponse = await response.json();

        if (loadMore) {
          setVideos((prev) => [...prev, ...(data.videos || [])]);
        } else {
          setVideos(data.videos || []);
        }

        setHasMore(data.hasMore ?? false);
        setCursor(data.nextCursor || null);
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        setError('Failed to load videos. Please try again.');
      } finally {
        setIsLoading(false);
      }
    },
    [emotionKey, cursor, hasMore]
  );

  // Initial fetch
  useEffect(() => {
    setVideos([]);
    setCursor(null);
    setHasMore(true);
    fetchVideos(false);
  }, [emotionKey]); // Only re-fetch when emotion changes

  // Load more handler
  const handleLoadMore = useCallback(() => {
    fetchVideos(true);
  }, [fetchVideos]);

  const color = getEmotionColor(emotionKey);
  const emoji = emotionData.emoji;
  const label = emotionData.leaderboardLabel;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1">
        {/* Hero section */}
        <section
          className="py-12 lg:py-16 bg-card border-b border-border"
          style={{
            background: `linear-gradient(135deg, color-mix(in srgb, ${color} 10%, transparent) 0%, color-mix(in srgb, ${color} 5%, transparent) 100%)`,
          }}
        >
          <Container>
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
              <Link href="/" className="hover:text-foreground transition-colors">
                Home
              </Link>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              <Link href="/explore" className="hover:text-foreground transition-colors">
                Explore
              </Link>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              <span style={{ color }}>{label}</span>
            </nav>

            {/* Title */}
            <div className="flex items-center gap-4 mb-6">
              <span
                className="text-6xl p-4 rounded-2xl"
                style={{ backgroundColor: `color-mix(in srgb, ${color} 20%, transparent)` }}
              >
                {emoji}
              </span>
              <div>
                <h1
                  className="text-3xl sm:text-4xl lg:text-5xl font-bold"
                  style={{ color }}
                >
                  {label} Videos
                </h1>
                <p className="text-muted-foreground mt-2 text-lg">
                  Videos ranked by {emotionData.label.toLowerCase()} sentiment in comments
                </p>
              </div>
            </div>

            {/* Category navigation */}
            <CategoryNav activeEmotion={emotionKey} />
          </Container>
        </section>

        {/* Video grid section */}
        <section className="py-12">
          <Container>
            {/* Stats header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div
                  className="w-1 h-8 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    {videos.length > 0 ? `${videos.length}+ Videos` : 'Loading...'}
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    Ranked by comment sentiment analysis
                  </p>
                </div>
              </div>

              {/* Sort/filter options (placeholder) */}
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Sort by:</span>
                <select className="px-3 py-1.5 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
                  <option>Highest Score</option>
                  <option>Most Recent</option>
                  <option>Most Views</option>
                  <option>Most Comments</option>
                </select>
              </div>
            </div>

            {/* Error state */}
            {error && (
              <div className="text-center py-8 bg-red-900/20 rounded-xl mb-6">
                <p className="text-red-400">{error}</p>
                <button
                  onClick={() => fetchVideos(false)}
                  className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Video grid with infinite scroll */}
            <InfiniteVideoGrid
              videos={videos}
              isLoading={isLoading}
              hasMore={hasMore}
              onLoadMore={handleLoadMore}
              size="large"
            />
          </Container>
        </section>

        {/* Explore other categories section */}
        <section className="py-12 bg-card border-t border-border">
          <Container>
            <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
              Explore Other Categories
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {LEADERBOARD_EMOTIONS.filter((e) => e !== emotionKey).map((emotion) => {
                const data = EMOTIONS[emotion];
                return (
                  <Link
                    key={emotion}
                    href={`/explore/${emotion.toLowerCase()}`}
                    className="group flex flex-col items-center p-4 bg-muted hover:bg-card rounded-xl border border-transparent hover:border-border transition-all duration-200 hover:shadow-md"
                  >
                    <span className="text-3xl mb-2 group-hover:scale-110 transition-transform duration-200">
                      {data.emoji}
                    </span>
                    <span className="font-medium text-muted-foreground text-sm text-center">
                      {data.leaderboardLabel}
                    </span>
                  </Link>
                );
              })}
            </div>
          </Container>
        </section>
      </main>

      <Footer />
    </div>
  );
}
