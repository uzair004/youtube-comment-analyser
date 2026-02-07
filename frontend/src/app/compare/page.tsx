'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { Header, Footer, Container } from '@/components/layout';
import { Button, Card, Input, Skeleton, Badge } from '@/components/ui';
import { EmotionChart } from '@/components/emotion';
import { fetchVideo, Video, extractVideoId } from '@/lib/api';
import {
  getEmotionLabel,
  getEmotionEmoji,
  getEmotionColor,
  EMOTION_KEYS,
  EmotionKey
} from '@/lib/emotions';

// SEO metadata is handled in layout or via generateMetadata in Next.js 13+
// For client components, we'll set document title dynamically

interface ComparisonDifference {
  emotion: string;
  label: string;
  emoji: string;
  videoAPercentage: number;
  videoBPercentage: number;
  difference: number;
  winner: 'A' | 'B';
}

interface Strength {
  video: 'A' | 'B';
  title: string;
  emotion: string;
  emoji: string;
  description: string;
}

// Calculate total from emotion scores
function calculateTotal(scores: Record<string, number>): number {
  return Object.values(scores).reduce((sum, count) => sum + count, 0);
}

// Get percentage for an emotion
function getPercentage(scores: Record<string, number>, emotion: string): number {
  const total = calculateTotal(scores);
  return total > 0 ? ((scores[emotion] || 0) / total) * 100 : 0;
}

// Find key differences between two videos
function findKeyDifferences(
  videoA: Video,
  videoB: Video,
  threshold: number = 5
): ComparisonDifference[] {
  const differences: ComparisonDifference[] = [];

  EMOTION_KEYS.forEach((emotion) => {
    const percentA = getPercentage(videoA.emotionScores, emotion);
    const percentB = getPercentage(videoB.emotionScores, emotion);
    const diff = Math.abs(percentA - percentB);

    if (diff >= threshold) {
      differences.push({
        emotion,
        label: getEmotionLabel(emotion),
        emoji: getEmotionEmoji(emotion),
        videoAPercentage: percentA,
        videoBPercentage: percentB,
        difference: diff,
        winner: percentA > percentB ? 'A' : 'B',
      });
    }
  });

  return differences.sort((a, b) => b.difference - a.difference);
}

// Find strengths for each video
function findStrengths(videoA: Video, videoB: Video): Strength[] {
  const strengths: Strength[] = [];

  // Positive emotions to highlight as strengths
  const positiveEmotions: EmotionKey[] = ['JOY', 'LOVE', 'FUNNY', 'INSPIRING', 'EDUCATIONAL'];
  const engagementEmotions: EmotionKey[] = ['SURPRISE', 'QUESTIONS', 'SUGGESTIONS'];

  positiveEmotions.forEach((emotion) => {
    const percentA = getPercentage(videoA.emotionScores, emotion);
    const percentB = getPercentage(videoB.emotionScores, emotion);

    if (percentA > 15 && percentA > percentB + 5) {
      strengths.push({
        video: 'A',
        title: videoA.title,
        emotion,
        emoji: getEmotionEmoji(emotion),
        description: `Higher ${getEmotionLabel(emotion).toLowerCase()} response (${percentA.toFixed(1)}% vs ${percentB.toFixed(1)}%)`,
      });
    }
    if (percentB > 15 && percentB > percentA + 5) {
      strengths.push({
        video: 'B',
        title: videoB.title,
        emotion,
        emoji: getEmotionEmoji(emotion),
        description: `Higher ${getEmotionLabel(emotion).toLowerCase()} response (${percentB.toFixed(1)}% vs ${percentA.toFixed(1)}%)`,
      });
    }
  });

  engagementEmotions.forEach((emotion) => {
    const percentA = getPercentage(videoA.emotionScores, emotion);
    const percentB = getPercentage(videoB.emotionScores, emotion);

    if (percentA > 10 && percentA > percentB + 3) {
      strengths.push({
        video: 'A',
        title: videoA.title,
        emotion,
        emoji: getEmotionEmoji(emotion),
        description: `More ${getEmotionLabel(emotion).toLowerCase()} engagement (${percentA.toFixed(1)}%)`,
      });
    }
    if (percentB > 10 && percentB > percentA + 3) {
      strengths.push({
        video: 'B',
        title: videoB.title,
        emotion,
        emoji: getEmotionEmoji(emotion),
        description: `More ${getEmotionLabel(emotion).toLowerCase()} engagement (${percentB.toFixed(1)}%)`,
      });
    }
  });

  return strengths;
}

// Video card skeleton
function VideoCardSkeleton() {
  return (
    <Card className="p-6">
      <Skeleton variant="rectangular" className="aspect-video w-full mb-4" />
      <Skeleton className="h-6 w-3/4 mb-2" />
      <Skeleton className="h-4 w-1/2 mb-4" />
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i}>
            <Skeleton className="h-4 w-1/4 mb-1" />
            <Skeleton variant="rectangular" className="h-6 w-full" />
          </div>
        ))}
      </div>
    </Card>
  );
}

// Video comparison card
function VideoComparisonCard({
  video,
  label,
  accentColor,
}: {
  video: Video;
  label: string;
  accentColor: string;
}) {
  return (
    <Card className="overflow-hidden">
      {/* Label banner */}
      <div
        className="px-4 py-2 text-white font-semibold text-center"
        style={{ backgroundColor: accentColor }}
      >
        {label}
      </div>

      {/* Thumbnail */}
      <div className="relative aspect-video bg-gray-100">
        <Image
          src={video.thumbnailUrlHigh || video.thumbnailUrl}
          alt={video.title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 50vw"
        />
        <div className="absolute bottom-2 right-2">
          <Badge emotion={video.dominantEmotion} size="sm" />
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100 line-clamp-2 mb-1">
          {video.title}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          {video.channelTitle}
        </p>

        {/* Stats */}
        <div className="flex gap-4 text-sm text-gray-500 dark:text-gray-400 mb-4">
          <span>{video.stats.commentCount.toLocaleString()} comments</span>
          <span>{video.stats.viewCount.toLocaleString()} views</span>
        </div>

        {/* Emotion Chart */}
        <EmotionChart emotionScores={video.emotionScores} maxBars={6} />
      </div>
    </Card>
  );
}

// Difference bar component
function DifferenceBar({ difference }: { difference: ComparisonDifference }) {
  const maxBarWidth = 40; // percentage of total width for each side
  const barWidthA = Math.min((difference.videoAPercentage / 50) * maxBarWidth, maxBarWidth);
  const barWidthB = Math.min((difference.videoBPercentage / 50) * maxBarWidth, maxBarWidth);
  const color = getEmotionColor(difference.emotion);

  return (
    <div className="py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {difference.emoji} {difference.label}
        </span>
        <span className="text-xs text-gray-500">
          {difference.difference.toFixed(1)}% difference
        </span>
      </div>
      <div className="flex items-center h-6">
        {/* Video A bar (right-aligned) */}
        <div className="flex-1 flex justify-end">
          <div
            className="h-full rounded-l-full transition-all duration-500"
            style={{
              width: `${barWidthA}%`,
              backgroundColor: '#8B5CF6', // Purple for Video A
              minWidth: difference.videoAPercentage > 0 ? '4px' : '0',
            }}
          />
        </div>
        {/* Center label */}
        <div className="w-20 text-center flex-shrink-0 text-xs text-gray-500 px-2">
          {difference.videoAPercentage.toFixed(1)}% | {difference.videoBPercentage.toFixed(1)}%
        </div>
        {/* Video B bar (left-aligned) */}
        <div className="flex-1 flex justify-start">
          <div
            className="h-full rounded-r-full transition-all duration-500"
            style={{
              width: `${barWidthB}%`,
              backgroundColor: '#F97316', // Orange for Video B
              minWidth: difference.videoBPercentage > 0 ? '4px' : '0',
            }}
          />
        </div>
      </div>
    </div>
  );
}

// Strength card component
function StrengthCard({ strength }: { strength: Strength }) {
  const bgColor = strength.video === 'A' ? 'bg-purple-50 dark:bg-purple-900/20' : 'bg-orange-50 dark:bg-orange-900/20';
  const borderColor = strength.video === 'A' ? 'border-purple-200 dark:border-purple-800' : 'border-orange-200 dark:border-orange-800';
  const textColor = strength.video === 'A' ? 'text-purple-700 dark:text-purple-300' : 'text-orange-700 dark:text-orange-300';

  return (
    <div className={`p-4 rounded-xl border ${bgColor} ${borderColor}`}>
      <div className="flex items-start gap-3">
        <span className="text-2xl">{strength.emoji}</span>
        <div>
          <p className={`font-medium ${textColor}`}>
            Video {strength.video}: {strength.title.slice(0, 40)}...
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {strength.description}
          </p>
        </div>
      </div>
    </div>
  );
}

function ComparePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Input states
  const [urlA, setUrlA] = useState('');
  const [urlB, setUrlB] = useState('');
  const [errorA, setErrorA] = useState('');
  const [errorB, setErrorB] = useState('');

  // Video states
  const [videoA, setVideoA] = useState<Video | null>(null);
  const [videoB, setVideoB] = useState<Video | null>(null);
  const [loadingA, setLoadingA] = useState(false);
  const [loadingB, setLoadingB] = useState(false);

  // Comparison state
  const [isComparing, setIsComparing] = useState(false);
  const [differences, setDifferences] = useState<ComparisonDifference[]>([]);
  const [strengths, setStrengths] = useState<Strength[]>([]);

  // Share state
  const [shareMessage, setShareMessage] = useState('');

  // Update document title
  useEffect(() => {
    if (videoA && videoB) {
      document.title = `Compare: ${videoA.title.slice(0, 30)} vs ${videoB.title.slice(0, 30)} | YouTube Comment Analyzer`;
    } else {
      document.title = 'Compare Videos | YouTube Comment Analyzer';
    }
  }, [videoA, videoB]);

  // Load videos from URL params on mount
  useEffect(() => {
    const videoAId = searchParams.get('a');
    const videoBId = searchParams.get('b');

    if (videoAId) {
      setUrlA(videoAId);
      loadVideo(videoAId, 'A');
    }
    if (videoBId) {
      setUrlB(videoBId);
      loadVideo(videoBId, 'B');
    }
  }, [searchParams]);

  // Calculate comparison when both videos are loaded
  useEffect(() => {
    if (videoA && videoB) {
      const diffs = findKeyDifferences(videoA, videoB);
      const strs = findStrengths(videoA, videoB);
      setDifferences(diffs);
      setStrengths(strs);
    }
  }, [videoA, videoB]);

  // Load a single video
  const loadVideo = useCallback(async (input: string, side: 'A' | 'B') => {
    const videoId = extractVideoId(input.trim()) || input.trim();

    if (!videoId) {
      if (side === 'A') {
        setErrorA('Please enter a valid YouTube URL or video ID');
      } else {
        setErrorB('Please enter a valid YouTube URL or video ID');
      }
      return;
    }

    if (side === 'A') {
      setLoadingA(true);
      setErrorA('');
    } else {
      setLoadingB(true);
      setErrorB('');
    }

    try {
      const video = await fetchVideo(videoId);
      if (side === 'A') {
        setVideoA(video);
      } else {
        setVideoB(video);
      }
    } catch {
      const errorMsg = 'Video not found. Make sure it has been analyzed first.';
      if (side === 'A') {
        setErrorA(errorMsg);
        setVideoA(null);
      } else {
        setErrorB(errorMsg);
        setVideoB(null);
      }
    } finally {
      if (side === 'A') {
        setLoadingA(false);
      } else {
        setLoadingB(false);
      }
    }
  }, []);

  // Handle compare button click
  const handleCompare = async () => {
    setIsComparing(true);

    const promises: Promise<void>[] = [];

    if (urlA && !videoA) {
      promises.push(loadVideo(urlA, 'A'));
    }
    if (urlB && !videoB) {
      promises.push(loadVideo(urlB, 'B'));
    }

    await Promise.all(promises);

    // Update URL with video IDs
    const videoAId = extractVideoId(urlA.trim()) || urlA.trim();
    const videoBId = extractVideoId(urlB.trim()) || urlB.trim();

    if (videoAId && videoBId) {
      const newUrl = `/compare?a=${videoAId}&b=${videoBId}`;
      router.push(newUrl, { scroll: false });
    }

    setIsComparing(false);
  };

  // Handle share button click
  const handleShare = async () => {
    const videoAId = videoA?.id || extractVideoId(urlA.trim()) || urlA.trim();
    const videoBId = videoB?.id || extractVideoId(urlB.trim()) || urlB.trim();

    if (!videoAId || !videoBId) {
      setShareMessage('Please compare two videos first');
      return;
    }

    const shareUrl = `${window.location.origin}/compare?a=${videoAId}&b=${videoBId}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareMessage('Link copied to clipboard!');
    } catch {
      setShareMessage('Failed to copy link');
    }

    setTimeout(() => setShareMessage(''), 3000);
  };

  // Reset video on URL change
  const handleUrlAChange = (value: string) => {
    setUrlA(value);
    setErrorA('');
    if (!value) setVideoA(null);
  };

  const handleUrlBChange = (value: string) => {
    setUrlB(value);
    setErrorB('');
    if (!value) setVideoB(null);
  };

  const hasVideos = videoA && videoB;
  const isLoading = loadingA || loadingB || isComparing;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <Header />

      <main className="flex-1 py-8">
        <Container>
          {/* Page Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-3">
              Compare Videos
            </h1>
            <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              See how audience emotions differ between two videos. Perfect for comparing your content
              to competitors or tracking how your audience sentiment has changed over time.
            </p>
          </div>

          {/* Input Section */}
          <Card className="p-6 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Video A Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <span
                    className="inline-block w-6 h-6 rounded-full text-white text-center leading-6 mr-2"
                    style={{ backgroundColor: '#8B5CF6' }}
                  >
                    A
                  </span>
                  Video A
                </label>
                <Input
                  placeholder="Paste YouTube URL or video ID..."
                  value={urlA}
                  onChange={(e) => handleUrlAChange(e.target.value)}
                  error={errorA}
                  disabled={isLoading}
                />
              </div>

              {/* Video B Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <span
                    className="inline-block w-6 h-6 rounded-full text-white text-center leading-6 mr-2"
                    style={{ backgroundColor: '#F97316' }}
                  >
                    B
                  </span>
                  Video B
                </label>
                <Input
                  placeholder="Paste YouTube URL or video ID..."
                  value={urlB}
                  onChange={(e) => handleUrlBChange(e.target.value)}
                  error={errorB}
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Compare Button */}
            <div className="mt-6 flex flex-col sm:flex-row justify-center gap-4">
              <Button
                onClick={handleCompare}
                loading={isLoading}
                disabled={!urlA || !urlB}
                size="lg"
                className="px-8"
              >
                {isLoading ? 'Loading...' : 'Compare Videos'}
              </Button>

              {hasVideos && (
                <Button
                  onClick={handleShare}
                  variant="outline"
                  size="lg"
                  className="px-8"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  Share Comparison
                </Button>
              )}
            </div>

            {/* Share message */}
            {shareMessage && (
              <p className="text-center mt-4 text-sm text-green-600 dark:text-green-400">
                {shareMessage}
              </p>
            )}
          </Card>

          {/* Loading State */}
          {isLoading && !hasVideos && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <VideoCardSkeleton />
              <VideoCardSkeleton />
            </div>
          )}

          {/* Comparison Results */}
          {hasVideos && (
            <>
              {/* Side-by-side video cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <VideoComparisonCard
                  video={videoA}
                  label="Video A"
                  accentColor="#8B5CF6"
                />
                <VideoComparisonCard
                  video={videoB}
                  label="Video B"
                  accentColor="#F97316"
                />
              </div>

              {/* Key Differences Section */}
              {differences.length > 0 && (
                <Card className="p-6 mb-8">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <svg className="w-6 h-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    Key Differences
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                    Emotions where audience reactions differ by 5% or more
                  </p>

                  {/* Legend */}
                  <div className="flex justify-center gap-6 mb-4 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded" style={{ backgroundColor: '#8B5CF6' }} />
                      <span className="text-gray-600 dark:text-gray-400">Video A</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded" style={{ backgroundColor: '#F97316' }} />
                      <span className="text-gray-600 dark:text-gray-400">Video B</span>
                    </div>
                  </div>

                  <div className="divide-y divide-gray-100 dark:divide-gray-800">
                    {differences.map((diff) => (
                      <DifferenceBar key={diff.emotion} difference={diff} />
                    ))}
                  </div>
                </Card>
              )}

              {/* No significant differences */}
              {differences.length === 0 && (
                <Card className="p-6 mb-8 text-center">
                  <div className="text-4xl mb-2">🤝</div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Similar Audience Reactions
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    These videos have remarkably similar emotional responses from viewers.
                    No significant differences detected (threshold: 5%).
                  </p>
                </Card>
              )}

              {/* Strengths Section */}
              {strengths.length > 0 && (
                <Card className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <svg className="w-6 h-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Your Strengths
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                    Positive audience reactions that stand out for each video
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {strengths.map((strength, index) => (
                      <StrengthCard key={index} strength={strength} />
                    ))}
                  </div>
                </Card>
              )}
            </>
          )}

          {/* Empty State */}
          {!hasVideos && !isLoading && (
            <Card className="p-12 text-center">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Ready to Compare
              </h3>
              <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
                Enter two YouTube video URLs above to see how their audience emotions compare.
                Videos must be analyzed first before comparing.
              </p>
            </Card>
          )}
        </Container>
      </main>

      <Footer />
    </div>
  );
}

// Loading fallback for Suspense
function ComparePageLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <Header />
      <main className="flex-1 py-8">
        <Container>
          <div className="text-center mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-3">
              Compare Videos
            </h1>
            <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<ComparePageLoading />}>
      <ComparePageContent />
    </Suspense>
  );
}
