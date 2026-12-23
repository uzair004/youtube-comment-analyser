'use client';

import { useState, useEffect } from 'react';
import { HomeLeaderboardData } from '@/lib/api';
import { getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';
import { formatNumber } from '@/components/home/VideoCard';
import HeroSection from '@/components/home/HeroSection';
import LeaderboardPreview from '@/components/home/LeaderboardPreview';
import RecentAnalyses from '@/components/home/RecentAnalyses';
import FeaturesSection from '@/components/home/FeaturesSection';
import StatsSection from '@/components/home/StatsSection';

// ── Page ────────────────────────────────────────────────────────────────────────

export default function Home() {
  const [leaderboardData, setLeaderboardData] = useState<HomeLeaderboardData | null>(null);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true);

  useEffect(() => {
    async function fetchLeaderboardData() {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api';
        const response = await fetch(`${apiUrl}/leaderboard`);
        if (!response.ok) throw new Error('Failed to fetch leaderboard');
        const apiData = await response.json();

        const categories = apiData.data?.categories || [];
        const trendingCategory = categories.find(
          (c: { emotion: string }) => c.emotion === 'ANGER'
        );
        const favoritesCategory = categories.find(
          (c: { emotion: string }) => c.emotion === 'LOVE'
        );

        const transformVideos = (videos: Array<{
          youtubeId: string;
          title: string;
          thumbnailUrl: string;
          channelName: string;
          dominantEmotion: string;
          viewCount?: number;
          totalComments?: number;
          emotionScores?: Record<string, number>;
        }>) =>
          videos.map((v) => ({
            videoId: v.youtubeId,
            title: v.title,
            thumbnailUrl: v.thumbnailUrl,
            channelName: v.channelName,
            dominantEmotion: v.dominantEmotion,
            emotionScore: v.emotionScores?.[v.dominantEmotion] || 0,
            viewCount: v.viewCount,
            commentCount: v.totalComments,
          }));

        // A video can rank in several categories; count it once
        const allVideos = [
          ...new Map<string, { youtubeId: string; totalComments?: number; dominantEmotion?: string }>(
            categories
              .flatMap((c: { videos: Array<{ youtubeId: string }> }) => c.videos || [])
              .map((v: { youtubeId: string }) => [v.youtubeId, v])
          ).values(),
        ];
        const totalComments = allVideos.reduce((sum, v) => sum + (v.totalComments || 0), 0);

        const emotionCounts: Record<string, number> = {};
        allVideos.forEach((v) => {
          if (v.dominantEmotion) {
            emotionCounts[v.dominantEmotion] = (emotionCounts[v.dominantEmotion] || 0) + 1;
          }
        });
        const dominantEmotion =
          Object.entries(emotionCounts).sort(([, a], [, b]) => b - a)[0]?.[0] || 'JOY';

        setLeaderboardData({
          trending: transformVideos(trendingCategory?.videos || []),
          favorites: transformVideos(favoritesCategory?.videos || []),
          stats: {
            totalVideos: allVideos.length,
            totalComments,
            dominantEmotionThisWeek: dominantEmotion,
          },
        });
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        setLeaderboardData({
          trending: [],
          favorites: [],
          stats: {
            totalVideos: 0,
            totalComments: 0,
            dominantEmotionThisWeek: 'JOY',
          },
        });
      } finally {
        setIsLoadingLeaderboard(false);
      }
    }
    fetchLeaderboardData();
  }, []);

  const dominantEmoji = leaderboardData?.stats.dominantEmotionThisWeek
    ? getEmotionEmoji(leaderboardData.stats.dominantEmotionThisWeek)
    : '?';
  const dominantLabel = leaderboardData?.stats.dominantEmotionThisWeek
    ? getEmotionLabel(leaderboardData.stats.dominantEmotionThisWeek)
    : 'Unknown';

  return (
    <>
      <HeroSection totalVideos={leaderboardData?.stats.totalVideos} />
      <LeaderboardPreview
        trending={leaderboardData?.trending || []}
        favorites={leaderboardData?.favorites || []}
        isLoading={isLoadingLeaderboard}
      />
      <RecentAnalyses />
      <FeaturesSection />
      {!!leaderboardData?.stats.totalVideos && <StatsSection
        videosCount={formatNumber(leaderboardData?.stats.totalVideos || 0)}
        commentsCount={formatNumber(leaderboardData?.stats.totalComments || 0)}
        dominantEmoji={dominantEmoji}
        dominantLabel={dominantLabel}
      />}
    </>
  );
}
