'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Header, Footer, Container } from '@/components/layout';
import VideoCard, { VideoCardSkeleton, VideoCardProps } from '@/components/video/VideoCard';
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

interface LeaderboardResponse {
  emotion: string;
  videos: LeaderboardVideo[];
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
        transition-all duration-200 text-sm
        ${
          isActive
            ? 'text-white shadow-lg scale-105'
            : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200 hover:border-gray-300'
        }
      `}
      style={
        isActive
          ? { backgroundColor: color, boxShadow: `0 4px 14px ${color}40` }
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
  activeEmotion: EmotionKey;
  onEmotionChange: (emotion: EmotionKey) => void;
}) {
  return (
    <div className="relative">
      {/* Gradient fade on edges */}
      <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-gray-50 to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-gray-50 to-transparent z-10 pointer-events-none" />

      {/* Scrollable tab container */}
      <div
        className="flex gap-3 overflow-x-auto pb-4 px-4 -mx-4 scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <VideoCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl">
        <div className="text-6xl mb-4">🎬</div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No videos yet</h3>
        <p className="text-gray-500 mb-6">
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
  const [activeEmotion, setActiveEmotion] = useState<EmotionKey>('FUNNY');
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
      // Check cache first - if we have data, show it immediately
      if (cacheRef.current[activeEmotion]) {
        setVideos(cacheRef.current[activeEmotion]);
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
        const response = await fetch(`${apiUrl}/leaderboard?emotion=${activeEmotion.toLowerCase()}`);

        if (!response.ok) {
          throw new Error('Failed to fetch leaderboard');
        }

        const data: LeaderboardResponse = await response.json();
        const newVideos = data.videos || [];

        // Only update if component is still mounted
        if (isMounted) {
          // Update cache
          cacheRef.current[activeEmotion] = newVideos;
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

  const activeEmotionData = EMOTIONS[activeEmotion];
  const activeColor = activeEmotionData.color;
  const activeLabel = activeEmotionData.leaderboardLabel;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <main className="flex-1">
        {/* Hero section with smooth color transition */}
        <section className="py-12 lg:py-16 relative overflow-hidden">
          {/* Background with smooth transition */}
          <div
            className="absolute inset-0 transition-opacity duration-300 ease-in-out"
            style={{
              background: `linear-gradient(135deg, ${activeColor}10 0%, ${activeColor}05 100%)`,
            }}
          />
          <Container className="relative z-10">
            <div className="text-center mb-8">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
                Explore{' '}
                <span
                  className="transition-colors duration-300"
                  style={{ color: activeColor }}
                >
                  {activeLabel}
                </span>{' '}
                Videos
              </h1>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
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
                  <span className="text-3xl">{activeEmotionData.emoji}</span>
                  <h2 className="text-2xl font-bold text-gray-900">{activeLabel}</h2>
                </div>
                <p className="text-gray-500 mt-1">
                  Top videos ranked by {activeEmotionData.label.toLowerCase()} sentiment
                </p>
              </div>
              <Link
                href={`/explore/${activeEmotion.toLowerCase()}`}
                className="flex items-center gap-2 text-purple-600 hover:text-purple-700 font-medium transition-colors"
              >
                View all
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </Link>
            </div>

            {/* Error state */}
            {error && (
              <div className="text-center py-8 bg-red-50 rounded-xl mb-6">
                <p className="text-red-600">{error}</p>
                <button
                  onClick={() => setActiveEmotion(activeEmotion)}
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
        <section className="py-12 bg-white">
          <Container>
            <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">
              Browse by Category
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {LEADERBOARD_EMOTIONS.map((emotion) => {
                const data = EMOTIONS[emotion];
                return (
                  <Link
                    key={emotion}
                    href={`/explore/${emotion.toLowerCase()}`}
                    className="group flex flex-col items-center p-6 bg-gray-50 hover:bg-white rounded-xl border-2 border-transparent hover:border-gray-200 transition-all duration-200 hover:shadow-lg"
                    style={
                      {
                        '--hover-border-color': data.color,
                      } as React.CSSProperties
                    }
                  >
                    <span className="text-4xl mb-3 group-hover:scale-110 transition-transform duration-200">
                      {data.emoji}
                    </span>
                    <span className="font-medium text-gray-900 text-sm text-center">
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
