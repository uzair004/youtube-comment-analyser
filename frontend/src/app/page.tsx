'use client';

import { useState, useEffect } from 'react';
import { useCountUp } from '@/hooks/use-count-up';
import { HomeLeaderboardData } from '@/lib/api';
import { getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';
import { formatNumber } from '@/components/home/VideoCard';
import HeroSection from '@/components/home/HeroSection';
import ProductShowcase from '@/components/home/ProductShowcase';
import LeaderboardPreview from '@/components/home/LeaderboardPreview';
import RecentAnalyses from '@/components/home/RecentAnalyses';
import FeaturesSection from '@/components/home/FeaturesSection';
import StatsSection from '@/components/home/StatsSection';
import { EmailCapture } from '@/components/layout';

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

        const categories = apiData.categories || [];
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

        const allVideos = categories.flatMap(
          (c: { videos: Array<{ totalComments?: number }> }) => c.videos || []
        );
        const totalComments = allVideos.reduce(
          (sum: number, v: { totalComments?: number }) => sum + (v.totalComments || 0),
          0
        );

        const emotionCounts: Record<string, number> = {};
        allVideos.forEach((v: { dominantEmotion?: string }) => {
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
            totalVideos: apiData.totalVideos || allVideos.length,
            totalComments: totalComments || 1250000,
            dominantEmotionThisWeek: dominantEmotion,
          },
        });
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        setLeaderboardData({
          trending: [],
          favorites: [],
          stats: {
            totalVideos: 42847,
            totalComments: 1250000,
            dominantEmotionThisWeek: 'JOY',
          },
        });
      } finally {
        setIsLoadingLeaderboard(false);
      }
    }
    fetchLeaderboardData();
  }, []);

  const commentsCounter = useCountUp(leaderboardData?.stats.totalComments || 1250000, 2500);

  const dominantEmoji = leaderboardData?.stats.dominantEmotionThisWeek
    ? getEmotionEmoji(leaderboardData.stats.dominantEmotionThisWeek)
    : '?';
  const dominantLabel = leaderboardData?.stats.dominantEmotionThisWeek
    ? getEmotionLabel(leaderboardData.stats.dominantEmotionThisWeek)
    : 'Unknown';

  return (
    <>
      <HeroSection totalVideos={leaderboardData?.stats.totalVideos} />
      <ProductShowcase />
      <LeaderboardPreview
        trending={leaderboardData?.trending || []}
        favorites={leaderboardData?.favorites || []}
        isLoading={isLoadingLeaderboard}
      />
      <RecentAnalyses />
      <FeaturesSection />
      <StatsSection
        videosCount={formatNumber(leaderboardData?.stats.totalVideos || 42847)}
        commentsCount={formatNumber(commentsCounter.count) + '+'}
        dominantEmoji={dominantEmoji}
        dominantLabel={dominantLabel}
        commentsCounterRef={commentsCounter.ref}
      />
      <EmailCapture variant="gradient" />
    </>
  );
}
