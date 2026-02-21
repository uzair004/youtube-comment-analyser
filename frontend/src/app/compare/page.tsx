'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { Share2, BarChart3, CheckCircle } from 'lucide-react';
import { Container } from '@/components/layout';
import { Button, Card, Input, Skeleton, Badge } from '@/components/ui';
import { EmptyState } from '@/components/ui/empty-state';
import { EmotionChart } from '@/components/emotion';
import { fetchVideo, Video, extractVideoId } from '@/lib/api';
import {
  getEmotionLabel,
  getEmotionEmoji,
  getEmotionColor,
  EMOTION_KEYS,
  EmotionKey,
} from '@/lib/emotions';

// Brand colors for comparison feature
const VIDEO_A_COLOR = '#8B5CF6';
const VIDEO_B_COLOR = '#F97316';

// Positive and negative emotion sets for sentiment score
const POSITIVE_EMOTIONS: EmotionKey[] = ['JOY', 'LOVE', 'FUNNY', 'INSPIRING', 'EDUCATIONAL'];
const NEGATIVE_EMOTIONS: EmotionKey[] = ['ANGER', 'SADNESS', 'FEAR'];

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

// Calculate sentiment score (weighted positive vs negative ratio)
function calculateSentimentScore(scores: Record<string, number>): number {
  const total = calculateTotal(scores);
  if (total === 0) return 50;

  const positiveSum = POSITIVE_EMOTIONS.reduce((sum, e) => sum + (scores[e] || 0), 0);
  const negativeSum = NEGATIVE_EMOTIONS.reduce((sum, e) => sum + (scores[e] || 0), 0);
  const sentimentTotal = positiveSum + negativeSum;

  if (sentimentTotal === 0) return 50;
  return Math.round((positiveSum / sentimentTotal) * 100);
}

// Get top 3 emotions for a video
function getTopEmotions(scores: Record<string, number>): Array<{ emotion: EmotionKey; percentage: number }> {
  const total = calculateTotal(scores);
  return EMOTION_KEYS
    .filter((e) => scores[e] > 0)
    .map((e) => ({ emotion: e, percentage: total > 0 ? ((scores[e] || 0) / total) * 100 : 0 }))
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 3);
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

// Video comparison card with full breakdown
function VideoComparisonCard({
  video,
  label,
  accentColor,
  syncMax,
}: {
  video: Video;
  label: string;
  accentColor: string;
  syncMax?: number;
}) {
  const topEmotions = getTopEmotions(video.emotionScores);
  const sentimentScore = calculateSentimentScore(video.emotionScores);
  const dominantPercentage = getPercentage(video.emotionScores, video.dominantEmotion);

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
      <div className="relative aspect-video bg-muted">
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
      <div className="p-4 space-y-4">
        <div>
          <h3 className="font-semibold text-foreground line-clamp-2 mb-1">
            {video.title}
          </h3>
          <p className="text-sm text-muted-foreground">
            {video.channelTitle}
          </p>
        </div>

        {/* Comment count */}
        <div className="text-sm text-muted-foreground">
          {video.stats.commentCount.toLocaleString()} comments analyzed
        </div>

        {/* Dominant emotion */}
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
          <span className="text-3xl">{getEmotionEmoji(video.dominantEmotion)}</span>
          <div>
            <p className="text-sm text-muted-foreground">Dominant Emotion</p>
            <p className="font-semibold text-foreground">
              {getEmotionLabel(video.dominantEmotion)}{' '}
              <span className="text-muted-foreground font-normal">
                ({dominantPercentage.toFixed(1)}%)
              </span>
            </p>
          </div>
        </div>

        {/* Top 3 emotions as pills */}
        <div>
          <p className="text-xs text-muted-foreground mb-2">Top Emotions</p>
          <div className="flex flex-wrap gap-2">
            {topEmotions.map(({ emotion, percentage }) => (
              <span
                key={emotion}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                style={{
                  backgroundColor: `color-mix(in srgb, ${getEmotionColor(emotion)} 20%, transparent)`,
                  color: getEmotionColor(emotion),
                }}
              >
                {getEmotionEmoji(emotion)} {getEmotionLabel(emotion)} {percentage.toFixed(1)}%
              </span>
            ))}
          </div>
        </div>

        {/* Sentiment score */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <span className="text-sm text-muted-foreground">Sentiment Score</span>
          <div className="flex items-center gap-2">
            <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${sentimentScore}%`,
                  backgroundColor: sentimentScore >= 60 ? 'var(--color-emotion-joy)' : sentimentScore >= 40 ? 'var(--color-emotion-surprise)' : 'var(--color-emotion-anger)',
                }}
              />
            </div>
            <span className="text-sm font-semibold text-foreground">{sentimentScore}%</span>
          </div>
        </div>

        {/* Synced emotion bar chart */}
        <EmotionChart
          emotionScores={video.emotionScores}
          syncMax={syncMax}
          simplified={false}
          maxBars={8}
        />
      </div>
    </Card>
  );
}

// Difference bar component
function DifferenceBar({ difference }: { difference: ComparisonDifference }) {
  const maxBarWidth = 40;
  const barWidthA = Math.min((difference.videoAPercentage / 50) * maxBarWidth, maxBarWidth);
  const barWidthB = Math.min((difference.videoBPercentage / 50) * maxBarWidth, maxBarWidth);

  return (
    <div className="py-3 border-b border-border last:border-0">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-muted-foreground">
          {difference.emoji} {difference.label}
        </span>
        <span className="text-xs text-muted-foreground">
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
              backgroundColor: VIDEO_A_COLOR,
              minWidth: difference.videoAPercentage > 0 ? '4px' : '0',
            }}
          />
        </div>
        {/* Center label */}
        <div className="w-20 text-center flex-shrink-0 text-xs text-muted-foreground px-2">
          {difference.videoAPercentage.toFixed(1)}% | {difference.videoBPercentage.toFixed(1)}%
        </div>
        {/* Video B bar (left-aligned) */}
        <div className="flex-1 flex justify-start">
          <div
            className="h-full rounded-r-full transition-all duration-500"
            style={{
              width: `${barWidthB}%`,
              backgroundColor: VIDEO_B_COLOR,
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
  const bgColor = strength.video === 'A' ? 'bg-purple-900/20' : 'bg-orange-900/20';
  const borderColor = strength.video === 'A' ? 'border-purple-800' : 'border-orange-800';
  const textColor = strength.video === 'A' ? 'text-purple-300' : 'text-orange-300';

  return (
    <div className={`p-4 rounded-xl border ${bgColor} ${borderColor}`}>
      <div className="flex items-start gap-3">
        <CheckCircle className="w-5 h-5 mt-0.5 text-green-500 flex-shrink-0" />
        <div>
          <p className={`font-medium ${textColor}`}>
            Video {strength.video}: {strength.title.slice(0, 40)}...
          </p>
          <p className="text-sm text-muted-foreground mt-1">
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

  // Mobile tab state
  const [activeTab, setActiveTab] = useState<'A' | 'B'>('A');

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

  // Compute synced max percentage for both charts
  const syncMax = hasVideos
    ? (() => {
        const totalA = calculateTotal(videoA.emotionScores);
        const totalB = calculateTotal(videoB.emotionScores);
        const allPercentagesA = EMOTION_KEYS.map((e) =>
          totalA > 0 ? ((videoA.emotionScores[e] || 0) / totalA) * 100 : 0
        );
        const allPercentagesB = EMOTION_KEYS.map((e) =>
          totalB > 0 ? ((videoB.emotionScores[e] || 0) / totalB) * 100 : 0
        );
        return Math.max(...allPercentagesA, ...allPercentagesB);
      })()
    : undefined;

  return (
    <div className="py-8">
      <Container>
        {/* Page Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">
            Compare Videos
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            See how audience emotions differ between two videos. Perfect for comparing your content
            to competitors or tracking how your audience sentiment has changed over time.
          </p>
        </div>

        {/* Input Section */}
        <Card className="p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Video A Input */}
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                <span
                  className="inline-block w-6 h-6 rounded-full text-white text-center leading-6 mr-2"
                  style={{ backgroundColor: VIDEO_A_COLOR }}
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
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                <span
                  className="inline-block w-6 h-6 rounded-full text-white text-center leading-6 mr-2"
                  style={{ backgroundColor: VIDEO_B_COLOR }}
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
                <Share2 className="w-5 h-5 mr-2" />
                Share Comparison
              </Button>
            )}
          </div>

          {/* Share message */}
          {shareMessage && (
            <p className="text-center mt-4 text-sm text-green-400">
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
            {/* Mobile tab bar */}
            <div className="flex md:hidden bg-card rounded-lg p-1 mb-6">
              <button
                onClick={() => setActiveTab('A')}
                className={`flex-1 py-3 rounded-md text-sm font-medium transition-colors touch-target ${
                  activeTab === 'A'
                    ? 'text-white'
                    : 'text-muted-foreground'
                }`}
                style={activeTab === 'A' ? { backgroundColor: VIDEO_A_COLOR } : undefined}
              >
                Video A
              </button>
              <button
                onClick={() => setActiveTab('B')}
                className={`flex-1 py-3 rounded-md text-sm font-medium transition-colors touch-target ${
                  activeTab === 'B'
                    ? 'text-white'
                    : 'text-muted-foreground'
                }`}
                style={activeTab === 'B' ? { backgroundColor: VIDEO_B_COLOR } : undefined}
              >
                Video B
              </button>
            </div>

            {/* Desktop: side-by-side video cards */}
            <div className="hidden md:grid md:grid-cols-2 gap-6 mb-8">
              <VideoComparisonCard
                video={videoA}
                label="Video A"
                accentColor={VIDEO_A_COLOR}
                syncMax={syncMax}
              />
              <VideoComparisonCard
                video={videoB}
                label="Video B"
                accentColor={VIDEO_B_COLOR}
                syncMax={syncMax}
              />
            </div>

            {/* Mobile: tabbed single view (both mounted, toggle visibility) */}
            <div className="md:hidden mb-8">
              <div className={activeTab === 'A' ? '' : 'hidden'}>
                <VideoComparisonCard
                  video={videoA}
                  label="Video A"
                  accentColor={VIDEO_A_COLOR}
                  syncMax={syncMax}
                />
              </div>
              <div className={activeTab === 'B' ? '' : 'hidden'}>
                <VideoComparisonCard
                  video={videoB}
                  label="Video B"
                  accentColor={VIDEO_B_COLOR}
                  syncMax={syncMax}
                />
              </div>
            </div>

            {/* Synced charts indicator */}
            <p className="text-xs text-muted-foreground text-center mb-6">
              Charts synced for accurate comparison
            </p>

            {/* Key Differences Section */}
            {differences.length > 0 && (
              <Card className="p-6 mb-8">
                <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                  <BarChart3 className="w-6 h-6 text-yellow-500" />
                  Key Differences
                </h2>
                <p className="text-muted-foreground text-sm mb-4">
                  Emotions where audience reactions differ by 5% or more
                </p>

                {/* Legend */}
                <div className="flex justify-center gap-6 mb-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded" style={{ backgroundColor: VIDEO_A_COLOR }} />
                    <span className="text-muted-foreground">Video A</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded" style={{ backgroundColor: VIDEO_B_COLOR }} />
                    <span className="text-muted-foreground">Video B</span>
                  </div>
                </div>

                <div className="divide-y divide-border">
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
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  Similar Audience Reactions
                </h3>
                <p className="text-muted-foreground">
                  These videos have remarkably similar emotional responses from viewers.
                  No significant differences detected (threshold: 5%).
                </p>
              </Card>
            )}

            {/* Strengths Section */}
            {strengths.length > 0 && (
              <Card className="p-6">
                <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                  <CheckCircle className="w-6 h-6 text-green-500" />
                  Your Strengths
                </h2>
                <p className="text-muted-foreground text-sm mb-4">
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
          <EmptyState
            icon={<span className="text-5xl">🔍</span>}
            title="Ready to Compare"
            description="Enter two YouTube video URLs above to see how their audience emotions compare. Videos must be analyzed first."
          />
        )}
      </Container>
    </div>
  );
}

// Loading fallback for Suspense
function ComparePageLoading() {
  return (
    <div className="py-8">
      <Container>
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">
            Compare Videos
          </h1>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </Container>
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
