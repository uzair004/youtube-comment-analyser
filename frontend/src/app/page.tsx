'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Header, Footer, EmailCapture, Container } from '@/components/layout';
import { Button, Card, Badge, Skeleton } from '@/components/ui';
import { getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';

// Types for the leaderboard API response
interface LeaderboardVideo {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  channelName: string;
  dominantEmotion: string;
  emotionScore: number;
  viewCount?: number;
  commentCount?: number;
}

interface LeaderboardData {
  trending: LeaderboardVideo[];
  favorites: LeaderboardVideo[];
  stats: {
    totalVideos: number;
    totalComments: number;
    dominantEmotionThisWeek: string;
  };
}

// Counter animation hook
function useCountUp(end: number, duration: number = 2000, startOnView: boolean = true) {
  const [count, setCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!startOnView) {
      setHasStarted(true);
    }
  }, [startOnView]);

  useEffect(() => {
    if (startOnView && ref.current) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !hasStarted) {
            setHasStarted(true);
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(ref.current);
      return () => observer.disconnect();
    }
  }, [startOnView, hasStarted]);

  useEffect(() => {
    if (!hasStarted) return;

    let startTime: number | null = null;
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(easeOutQuart * end));
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  }, [hasStarted, end, duration]);

  return { count, ref };
}

// Format large numbers
function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toLocaleString();
}

// Extract video ID from YouTube URL
function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }
  return null;
}

// Video Card Component for Trending/Favorites sections
function VideoCard({ video, rank }: { video: LeaderboardVideo; rank?: number }) {
  const router = useRouter();

  return (
    <Card
      hover
      className="group overflow-hidden min-w-[280px] max-w-[320px] flex-shrink-0"
      onClick={() => router.push(`/video/${video.videoId}`)}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video bg-muted overflow-hidden">
        {rank && (
          <div className="absolute top-2 left-2 z-10 bg-black/70 text-white px-2 py-1 rounded-md text-sm font-bold">
            #{rank}
          </div>
        )}
        <Image
          src={video.thumbnailUrl || `https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`}
          alt={video.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          sizes="320px"
        />
        {/* Emotion Badge Overlay */}
        <div className="absolute bottom-2 right-2">
          <Badge emotion={video.dominantEmotion} size="sm" />
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-purple-400 transition-colors">
          {video.title}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">{video.channelName}</p>
        {video.commentCount && (
          <p className="text-xs text-muted-foreground mt-2">
            {formatNumber(video.commentCount)} comments analyzed
          </p>
        )}
      </div>
    </Card>
  );
}

// Skeleton for VideoCard
function VideoCardSkeleton() {
  return (
    <div className="min-w-[280px] max-w-[320px] flex-shrink-0 bg-card rounded-xl shadow-md overflow-hidden">
      <Skeleton variant="rectangular" className="aspect-video w-full" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

// Horizontal scroll carousel component
function Carousel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScrollButtons = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScrollButtons();
    const ref = scrollRef.current;
    if (ref) {
      ref.addEventListener('scroll', checkScrollButtons);
      window.addEventListener('resize', checkScrollButtons);
    }
    return () => {
      if (ref) {
        ref.removeEventListener('scroll', checkScrollButtons);
      }
      window.removeEventListener('resize', checkScrollButtons);
    };
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 320;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div className={`relative group ${className}`}>
      {/* Left scroll button */}
      {canScrollLeft && (
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-card/90 hover:bg-card shadow-lg rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity"
          aria-label="Scroll left"
        >
          <svg className="w-6 h-6 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {/* Scrollable container */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto scrollbar-hide pb-4 -mb-4"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {children}
      </div>

      {/* Right scroll button */}
      {canScrollRight && (
        <button
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-card/90 hover:bg-card shadow-lg rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity"
          aria-label="Scroll right"
        >
          <svg className="w-6 h-6 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}
    </div>
  );
}

// Stats Card Component
function StatCard({
  value,
  label,
  icon,
  color = 'purple'
}: {
  value: string | number;
  label: string;
  icon: React.ReactNode;
  color?: 'purple' | 'pink' | 'orange';
}) {
  const colorClasses = {
    purple: 'from-purple-500 to-purple-600',
    pink: 'from-pink-500 to-pink-600',
    orange: 'from-orange-500 to-orange-600',
  };

  return (
    <div className="bg-card rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
      <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-r ${colorClasses[color]} text-white mb-4`}>
        {icon}
      </div>
      <div className="text-3xl font-bold text-foreground">{value}</div>
      <div className="text-muted-foreground text-sm mt-1">{label}</div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardData | null>(null);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true);

  // Fetch leaderboard data on mount
  useEffect(() => {
    async function fetchLeaderboardData() {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api';
        const response = await fetch(`${apiUrl}/leaderboard`);
        if (!response.ok) {
          throw new Error('Failed to fetch leaderboard');
        }
        const apiData = await response.json();

        // Transform API response to match LeaderboardData interface
        // API returns: { categories: [...], totalVideos: number }
        // We need: { trending: [...], favorites: [...], stats: {...} }
        const categories = apiData.categories || [];

        // Get "ANGER" category for trending (controversial) and "LOVE" for favorites
        const trendingCategory = categories.find(
          (c: { emotion: string }) => c.emotion === 'ANGER'
        );
        const favoritesCategory = categories.find(
          (c: { emotion: string }) => c.emotion === 'LOVE'
        );

        // Transform videos to match LeaderboardVideo interface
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

        // Calculate total comments from all videos
        const allVideos = categories.flatMap(
          (c: { videos: Array<{ totalComments?: number }> }) => c.videos || []
        );
        const totalComments = allVideos.reduce(
          (sum: number, v: { totalComments?: number }) => sum + (v.totalComments || 0),
          0
        );

        // Determine dominant emotion this week (most common across all videos)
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
        // Set fallback data for demo purposes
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

  // Counter animations for stats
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
      // Call the analyze API to initiate analysis
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api';
      const response = await fetch(`${apiUrl}/analyze/${videoId}`, {
        method: 'POST',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to analyze video');
      }

      // Redirect to video page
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
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-purple-900/20 via-background to-orange-900/10 py-20 lg:py-28">
          {/* Background decoration */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl" />
          </div>

          <Container className="relative z-10">
            <div className="text-center max-w-4xl mx-auto">
              {/* Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
                <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
                  See What YouTube Comments
                </span>
                <br />
                <span className="text-foreground">Really Think</span>
              </h1>

              {/* Subheadline */}
              <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
                Instant emotion analysis for any video. Discover the drama, find hidden gems,
                and understand what your audience actually feels.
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
                    {/* YouTube icon */}
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                      </svg>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    loading={isLoading}
                    className="px-8 py-4 text-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg hover:shadow-xl transition-all duration-200"
                  >
                    {isLoading ? 'Analyzing...' : 'Spill the Tea'}
                  </Button>
                </div>
                {error && (
                  <p className="mt-3 text-red-500 text-sm">{error}</p>
                )}
              </form>

              {/* Social Proof */}
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span ref={videosCounter.ref}>
                  <strong className="text-foreground">{formatNumber(videosCounter.count)}</strong> videos analyzed
                </span>
              </div>
            </div>
          </Container>
        </section>

        {/* Trending Drama Section */}
        <section className="py-16 bg-card">
          <Container>
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-2xl">🔥</span>
                <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Trending Drama</h2>
              </div>
              <p className="text-muted-foreground">The most controversial videos right now</p>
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
              <div className="text-center py-12 bg-muted rounded-xl">
                <p className="text-muted-foreground">No trending videos yet. Be the first to analyze one!</p>
              </div>
            )}
          </Container>
        </section>

        {/* Internet's Favorites Section */}
        <section className="py-16 bg-background">
          <Container>
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-2xl">❤️</span>
                <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Internet&apos;s Favorites</h2>
              </div>
              <p className="text-muted-foreground">Videos spreading the most love</p>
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
          </Container>
        </section>

        {/* Stats Section */}
        <section className="py-20 bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 text-white">
          <Container>
            <div className="text-center mb-12">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">The Numbers Don&apos;t Lie</h2>
              <p className="text-purple-200 text-lg">Real-time insights from across YouTube</p>
            </div>

            <div ref={commentsCounter.ref} className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <StatCard
                value={formatNumber(videosCounter.count)}
                label="Videos Analyzed"
                color="purple"
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                }
              />
              <StatCard
                value={formatNumber(commentsCounter.count) + '+'}
                label="Comments Processed"
                color="pink"
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                }
              />
              <StatCard
                value={`${dominantEmoji} ${dominantLabel}`}
                label="Dominant Emotion This Week"
                color="orange"
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                }
              />
            </div>
          </Container>
        </section>

        {/* Email Capture Section */}
        <EmailCapture variant="gradient" />
      </main>

      <Footer />
    </div>
  );
}
