'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Video,
  Users,
  GitCompare,
  KeyRound,
  LayoutDashboard,
  Sparkles,
} from 'lucide-react';
import { EmailCapture, Container } from '@/components/layout';
import { Button, Badge, Skeleton, buttonVariants } from '@/components/ui';
import { extractVideoId, HomeLeaderboardData } from '@/lib/api';
import { getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';
import { useCountUp } from '@/hooks/use-count-up';
import MockupFrame from '@/components/home/MockupFrame';
import FeatureCard from '@/components/home/FeatureCard';
import Carousel from '@/components/home/Carousel';
import VideoCard, { VideoCardSkeleton, formatNumber } from '@/components/home/VideoCard';
import StatCard from '@/components/home/StatCard';

// ── Page ────────────────────────────────────────────────────────────────────────

export default function Home() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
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

  const videosCounter = useCountUp(leaderboardData?.stats.totalVideos || 42847, 2000);
  const commentsCounter = useCountUp(leaderboardData?.stats.totalComments || 1250000, 2500);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const videoId = extractVideoId(url.trim());
    if (!videoId) {
      setError('Please enter a valid YouTube URL or video ID');
      return;
    }

    setIsLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api';
      const response = await fetch(`${apiUrl}/analyze/${videoId}`, { method: 'POST' });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to analyze video');
      }
      router.push(`/video/${videoId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setIsLoading(false);
    }
  };

  const dominantEmoji = leaderboardData?.stats.dominantEmotionThisWeek
    ? getEmotionEmoji(leaderboardData.stats.dominantEmotionThisWeek)
    : '?';
  const dominantLabel = leaderboardData?.stats.dominantEmotionThisWeek
    ? getEmotionLabel(leaderboardData.stats.dominantEmotionThisWeek)
    : 'Unknown';

  return (
    <>
      {/* ── Section 1: Hero ──────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-background py-20 lg:py-28">
        {/* Subtle radial glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-3xl" />
        </div>

        <Container className="relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            {/* Category pill */}
            <div className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1.5 text-sm text-muted-foreground mb-6">
              AI-Powered YouTube Comment Analysis
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
              Decode the{' '}
              <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
                Real Reaction
              </span>
              <br />
              Behind Every Video
            </h1>

            {/* Subheadline */}
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
              Instant emotion analysis for any YouTube video. Discover the drama,
              find hidden gems, and understand what audiences actually feel.
            </p>

            {/* URL Input Form */}
            <form onSubmit={handleSubmit} className="max-w-2xl mx-auto mb-8">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setError('');
                    }}
                    placeholder="Paste YouTube URL here..."
                    className={`w-full px-5 py-4 text-lg rounded-xl border-2 bg-card shadow-sm transition-all duration-200 focus:outline-none focus:shadow-lg ${
                      error
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-border focus:border-purple-500'
                    }`}
                    disabled={isLoading}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </div>
                </div>
                <Button
                  type="submit"
                  size="lg"
                  loading={isLoading}
                  className="px-8 py-4 text-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  {isLoading ? 'Analyzing...' : 'Analyze Video'}
                </Button>
              </div>
              {error && <p className="mt-3 text-red-500 text-sm">{error}</p>}
            </form>

            {/* Social proof */}
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span ref={videosCounter.ref}>
                <strong className="text-foreground">{formatNumber(videosCounter.count)}</strong> videos analyzed
                <span className="mx-1.5 text-border">·</span>
                100% Free to start
              </span>
            </div>
          </div>
        </Container>
      </section>

      {/* ── Section 2: Product Showcase ──────────────────────────────────── */}
      <section className="py-20 bg-card">
        <Container>
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-foreground">
              See the Full Picture in Seconds
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Go beyond likes and dislikes. Understand the emotional landscape of any video&apos;s comment section.
            </p>
          </div>

          {/* 3-column feature previews */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {/* Emotion Breakdown */}
            <div>
              <MockupFrame variant="card" className="mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-1">Emotion Breakdown</h3>
              <p className="text-sm text-muted-foreground">
                See exactly how audiences feel — joy, anger, love, and more — at a glance.
              </p>
            </div>

            {/* Audience Verdict */}
            <div>
              <div className="bg-card rounded-xl shadow-md border border-border p-5 mb-4">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-4xl">😊</span>
                  <div>
                    <p className="text-lg font-bold text-foreground">Joyful</p>
                    <p className="text-sm text-muted-foreground">34.2% dominant</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge emotion="JOY" size="sm" />
                  <Badge emotion="LOVE" size="sm" />
                  <Badge emotion="FUNNY" size="sm" />
                </div>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">Audience Verdict</h3>
              <p className="text-sm text-muted-foreground">
                One look tells you the dominant reaction — no scrolling required.
              </p>
            </div>

            {/* Smart Filtering */}
            <div>
              <div className="bg-card rounded-xl shadow-md border border-border p-5 mb-4">
                <div className="space-y-2">
                  <Badge emotion="JOY" size="sm" />
                  <Badge emotion="ANGER" size="sm" />
                  <Badge emotion="LOVE" size="sm" />
                  <Badge emotion="SADNESS" size="sm" />
                  <Badge emotion="FUNNY" size="sm" />
                </div>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">Smart Filtering</h3>
              <p className="text-sm text-muted-foreground">
                Filter comments by emotion to find exactly the reactions you&apos;re looking for.
              </p>
            </div>
          </div>

          {/* Full-width browser mockup */}
          <MockupFrame variant="browser" className="max-w-4xl mx-auto" />
        </Container>
      </section>

      {/* ── Section 3: Explore ───────────────────────────────────────────── */}
      <section className="py-16 bg-background">
        <Container>
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-foreground">
              Discover What&apos;s Trending
            </h2>
            <p className="text-muted-foreground text-lg">
              Browse the internet&apos;s most talked-about videos, ranked by emotion.
            </p>
          </div>

          {/* Trending Drama */}
          <div className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🔥</span>
                <h3 className="text-2xl font-bold text-foreground">Trending Drama</h3>
              </div>
              <Link
                href="/explore"
                className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
              >
                View all &rarr;
              </Link>
            </div>

            {isLoadingLeaderboard ? (
              <Carousel>
                {[...Array(5)].map((_, i) => (
                  <VideoCardSkeleton key={i} />
                ))}
              </Carousel>
            ) : leaderboardData?.trending && leaderboardData.trending.length > 0 ? (
              <Carousel>
                {leaderboardData.trending.map((video, index) => (
                  <VideoCard key={video.videoId} video={video} rank={index + 1} />
                ))}
              </Carousel>
            ) : (
              <div className="text-center py-12 bg-card rounded-xl">
                <p className="text-muted-foreground">No trending videos yet. Be the first to analyze one!</p>
              </div>
            )}
          </div>

          {/* Internet's Favorites */}
          <div className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <span className="text-2xl">❤️</span>
                <h3 className="text-2xl font-bold text-foreground">Internet&apos;s Favorites</h3>
              </div>
              <Link
                href="/explore"
                className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
              >
                View all &rarr;
              </Link>
            </div>

            {isLoadingLeaderboard ? (
              <Carousel>
                {[...Array(5)].map((_, i) => (
                  <VideoCardSkeleton key={i} />
                ))}
              </Carousel>
            ) : leaderboardData?.favorites && leaderboardData.favorites.length > 0 ? (
              <Carousel>
                {leaderboardData.favorites.map((video, index) => (
                  <VideoCard key={video.videoId} video={video} rank={index + 1} />
                ))}
              </Carousel>
            ) : (
              <div className="text-center py-12 bg-card rounded-xl">
                <p className="text-muted-foreground">No favorites yet. Discover videos the internet loves!</p>
              </div>
            )}
          </div>

          {/* Explore CTA */}
          <div className="text-center">
            <Link
              href="/explore"
              className={buttonVariants({ variant: 'outline', size: 'lg' })}
            >
              Explore All Videos
            </Link>
          </div>
        </Container>
      </section>

      {/* ── Section 4: For Creators ──────────────────────────────────────── */}
      <section className="py-20 bg-card border-t-2 border-purple-500/20">
        <Container>
          <div className="text-center mb-12">
            <div className="inline-flex items-center rounded-full bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 px-4 py-1.5 text-sm font-semibold text-purple-400 mb-4">
              FOR CREATORS
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-foreground">
              Go Beyond Surface-Level Metrics
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Understand your audience on a deeper level. Tools built for creators who want to know what their viewers really think.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto mb-10">
            <FeatureCard
              icon={<Video className="size-5" />}
              title="Deep Video Analysis"
              description="Analyze any video's comment section with AI-powered emotion detection across 10+ emotions."
              gradient
            />
            <FeatureCard
              icon={<Users className="size-5" />}
              title="Audience Monitoring"
              description="Track how audience sentiment shifts over time as new comments roll in."
              gradient
            />
            <FeatureCard
              icon={<GitCompare className="size-5" />}
              title="Competitor Comparison"
              description="Compare audience reactions across multiple videos side by side."
              gradient
            />
            <FeatureCard
              icon={<KeyRound className="size-5" />}
              title="API Access"
              description="Integrate emotion analysis directly into your workflow with our REST API."
              gradient
            />
            <FeatureCard
              icon={<LayoutDashboard className="size-5" />}
              title="Channel Dashboard"
              description="A unified view of your channel's emotional footprint across all your videos."
              gradient
            />
            <FeatureCard
              icon={<Sparkles className="size-5" />}
              title="AI Insights"
              description="Get AI-generated summaries and actionable recommendations from your comments."
              gradient
            />
          </div>

          <div className="text-center">
            <Link
              href="/api-keys"
              className={`${buttonVariants({ size: 'lg' })} bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700`}
            >
              Start Free Trial
            </Link>
          </div>
        </Container>
      </section>

      {/* ── Section 5: Stats ─────────────────────────────────────────────── */}
      <section className="py-20 bg-background border-y border-border">
        <Container>
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-foreground">
              Trusted by Thousands
            </h2>
            <p className="text-muted-foreground text-lg">Real-time insights from across YouTube</p>
          </div>

          <div ref={commentsCounter.ref} className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <StatCard
              value={formatNumber(videosCounter.count)}
              label="Videos Analyzed"
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              }
            />
            <StatCard
              value={formatNumber(commentsCounter.count) + '+'}
              label="Comments Processed"
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              }
            />
            <StatCard
              value={`${dominantEmoji} ${dominantLabel}`}
              label="Dominant Emotion This Week"
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              }
            />
          </div>
        </Container>
      </section>

      {/* ── Section 6: Email Capture ─────────────────────────────────────── */}
      <EmailCapture variant="gradient" />
    </>
  );
}
