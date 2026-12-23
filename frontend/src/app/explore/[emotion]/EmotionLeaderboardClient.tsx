'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ChevronRight, Loader2 } from 'lucide-react';
import { Container } from '@/components/layout';
import VideoCard, { VideoCardSkeleton } from '@/components/video/VideoCard';
import { EmptyState } from '@/components/ui/empty-state';
import {
  EMOTIONS,
  LEADERBOARD_EMOTIONS,
  getEmotionColor,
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

// Rows come straight from SQL, so columns are snake_case
interface LeaderboardRow {
  youtube_id: string;
  title: string;
  thumbnail_url: string;
  channel_name: string;
  dominant_emotion: string;
  emotion_score: number;
  emotion_scores: Record<string, number>;
  view_count?: number;
  total_comments?: number;
}

interface LeaderboardResponse {
  data: { emotion: string; videos: LeaderboardRow[] };
}

const PAGE_SIZE = 12;

function toLeaderboardVideo(row: LeaderboardRow): LeaderboardVideo {
  return {
    videoId: row.youtube_id,
    title: row.title,
    thumbnailUrl: row.thumbnail_url,
    channelName: row.channel_name,
    dominantEmotion: row.dominant_emotion,
    emotionScore: row.emotion_score,
    emotionScores: row.emotion_scores,
    viewCount: row.view_count,
    commentCount: row.total_comments,
  };
}

// Props for the client component
interface EmotionLeaderboardClientProps {
  emotionKey: EmotionKey;
  emotionData: Emotion;
}

// "All" pill linking back to /explore
function AllChip({ isActive }: { isActive: boolean }) {
  return (
    <Link
      href="/explore"
      className={`
        flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap font-medium
        transition-all duration-200 text-sm
        ${
          isActive
            ? 'text-white shadow-lg bg-gradient-to-r from-purple-500 to-pink-500'
            : 'bg-card text-muted-foreground hover:bg-muted border border-border'
        }
      `}
    >
      <span className="text-base">🌟</span>
      <span className="hidden sm:inline">All</span>
    </Link>
  );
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
        <AllChip isActive={false} />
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
      <EmptyState
        icon={<span className="text-5xl">🎬</span>}
        title="No videos yet"
        description="Be the first to analyze a video in this category!"
        action={{ label: 'Analyze a Video', href: '/' }}
      />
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
            className="flex items-center gap-2 px-6 py-3 bg-card border border-border rounded-full text-muted-foreground hover:bg-muted hover:border-border transition-all duration-200 font-medium"
          >
            <Loader2 className="w-4 h-4" />
            Load more videos
          </button>
        </div>
      )}

      {/* End of list indicator */}
      {!hasMore && videos.length > 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <p>You&apos;ve reached the end of the list</p>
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
  const [nextOffset, setNextOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Fetch leaderboard data
  const fetchVideos = useCallback(
    async (loadMore = false) => {
      if (loadMore && !hasMore) return;

      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          limit: String(PAGE_SIZE),
        });

        const offset = loadMore ? nextOffset : 0;
        params.append('offset', String(offset));

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api';
        const response = await fetch(`${apiUrl}/leaderboard/${emotionKey.toLowerCase()}?${params}`);

        if (!response.ok) {
          throw new Error('Failed to fetch leaderboard');
        }

        const { data }: LeaderboardResponse = await response.json();
        const page = data.videos.map(toLeaderboardVideo);

        setVideos((prev) => (loadMore ? [...prev, ...page] : page));
        setHasMore(page.length === PAGE_SIZE);
        setNextOffset(offset + page.length);
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        setError('Failed to load videos. Please try again.');
      } finally {
        setIsLoading(false);
      }
    },
    [emotionKey, nextOffset, hasMore]
  );

  // Initial fetch
  useEffect(() => {
    setVideos([]);
    setNextOffset(0);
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
    <>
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
            <ChevronRight className="w-4 h-4" />
            <Link href="/explore" className="hover:text-foreground transition-colors">
              Explore
            </Link>
            <ChevronRight className="w-4 h-4" />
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

            {/* Sort/filter options */}
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Sort by:</span>
              <select className="px-3 py-1.5 bg-card border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-purple-500">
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
    </>
  );
}
