import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchVideo, formatCount, formatDate, Video, LeaderboardEntry, fetchRelatedVideos } from '@/lib/api';
import { getEmotionColor, getEmotionEmoji, getEmotionLabel, EMOTION_KEYS } from '@/lib/emotions';
import Container from '@/components/layout/Container';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import EmotionChart from '@/components/emotion/EmotionChart';
import VideoPageClient from './VideoPageClient';

interface VideoPageProps {
  params: Promise<{ id: string }>;
}

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: VideoPageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const video = await fetchVideo(id);
    const dominantEmotionLabel = getEmotionLabel(video.dominantEmotion);

    return {
      title: `${video.title} - Comment Analysis | YouTube Comment Analyzer`,
      description: `Emotion analysis of "${video.title}" by ${video.channelTitle}. Dominant emotion: ${dominantEmotionLabel}. ${formatCount(video.stats.commentCount)} comments analyzed.`,
      keywords: [
        'YouTube',
        'comment analysis',
        video.channelTitle,
        dominantEmotionLabel,
        'sentiment analysis',
        'emotion detection',
      ],
      openGraph: {
        title: `${video.title} - Comment Emotion Analysis`,
        description: `See what viewers really think about "${video.title}". Dominant emotion: ${dominantEmotionLabel}.`,
        images: [{ url: video.thumbnailUrlHigh, alt: video.title }],
        type: 'article',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${video.title} - Comment Analysis`,
        description: `Dominant emotion: ${dominantEmotionLabel}. ${formatCount(video.stats.commentCount)} comments analyzed.`,
        images: [video.thumbnailUrlHigh],
      },
    };
  } catch {
    return {
      title: 'Video Not Found | YouTube Comment Analyzer',
      description: 'The requested video analysis could not be found.',
    };
  }
}

// Video Hero Section
function VideoHero({ video }: { video: Video }) {
  return (
    <div className="relative">
      {/* Background blur effect */}
      <div
        className="absolute inset-0 opacity-20 blur-3xl"
        style={{
          backgroundImage: `url(${video.thumbnailUrlHigh})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="relative grid md:grid-cols-2 gap-8 items-center py-8">
        {/* Thumbnail */}
        <div className="relative aspect-video rounded-xl overflow-hidden shadow-2xl">
          <img
            src={video.thumbnailUrlHigh}
            alt={video.title}
            className="w-full h-full object-cover"
          />
          <a
            href={`https://youtube.com/watch?v=${video.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity"
          >
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </a>
        </div>

        {/* Video Info */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-3 line-clamp-3">
            {video.title}
          </h1>

          <a
            href={`https://youtube.com/channel/${video.channelId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-primary-500 transition-colors mb-4"
          >
            <div className="w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center text-sm font-bold">
              {video.channelTitle.charAt(0)}
            </div>
            <span className="font-medium">{video.channelTitle}</span>
          </a>

          {/* Stats */}
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <span className="font-semibold">{formatCount(video.stats.viewCount)}</span>
              <span className="text-sm">views</span>
            </div>

            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
              </svg>
              <span className="font-semibold">{formatCount(video.stats.likeCount)}</span>
              <span className="text-sm">likes</span>
            </div>

            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span className="font-semibold">{formatCount(video.stats.commentCount)}</span>
              <span className="text-sm">comments</span>
            </div>
          </div>

          {/* Analyzed date */}
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Analyzed on {formatDate(video.analyzedAt)}
          </p>
        </div>
      </div>
    </div>
  );
}

// Audience Verdict Section
function AudienceVerdict({ video }: { video: Video }) {
  const dominantEmoji = getEmotionEmoji(video.dominantEmotion);
  const dominantLabel = getEmotionLabel(video.dominantEmotion);
  const dominantColor = getEmotionColor(video.dominantEmotion);

  // Get top 3 emotions
  const topEmotions = Object.entries(video.emotionScores)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3);

  const total = Object.values(video.emotionScores).reduce((sum, count) => sum + count, 0);

  return (
    <Card className="p-6 md:p-8">
      <div className="text-center mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
          Audience Verdict
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          How viewers emotionally responded to this video
        </p>
      </div>

      <div
        className="text-center py-8 rounded-xl mb-6"
        style={{ backgroundColor: `${dominantColor}15` }}
      >
        <div className="text-6xl mb-3">{dominantEmoji}</div>
        <h3
          className="text-2xl font-bold mb-2"
          style={{ color: dominantColor }}
        >
          Predominantly {dominantLabel}
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          {((video.emotionScores[video.dominantEmotion] / total) * 100).toFixed(1)}% of comments express this emotion
        </p>
      </div>

      <div className="flex justify-center gap-4 flex-wrap">
        {topEmotions.map(([emotion, count]) => (
          <div
            key={emotion}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-gray-100 dark:bg-gray-800"
          >
            <span>{getEmotionEmoji(emotion)}</span>
            <span className="font-medium text-gray-700 dark:text-gray-300">
              {getEmotionLabel(emotion)}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {((count / total) * 100).toFixed(0)}%
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

// Emotion Breakdown Section
function EmotionBreakdown({ video }: { video: Video }) {
  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
        Emotion Distribution
      </h2>
      <EmotionChart emotionScores={video.emotionScores} />
    </Card>
  );
}

// Transcript Link Section
function TranscriptLink({ video }: { video: Video }) {
  if (!video.hasTranscript) return null;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Transcript Insights
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              View detailed analysis of the video transcript
            </p>
          </div>
        </div>
        <a
          href={`/video/${video.id}/transcript`}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
        >
          View Insights
        </a>
      </div>
    </Card>
  );
}

// Share Button Section
function ShareSection({ video }: { video: Video }) {
  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/video/${video.id}`;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
            Share this Analysis
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Let others see what the comments reveal
          </p>
        </div>
        <div className="flex gap-3">
          <button
            className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg text-gray-700 dark:text-gray-300 font-medium transition-colors flex items-center gap-2"
            aria-label="Copy link"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Copy Link
          </button>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out the emotion analysis of "${video.title}"`)}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-[#1DA1F2] hover:bg-[#1a8cd8] text-white rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
            </svg>
            Tweet
          </a>
        </div>
      </div>
    </Card>
  );
}

// Related Videos Section
function RelatedVideos({ videos }: { videos: LeaderboardEntry[] }) {
  if (!videos || videos.length === 0) return null;

  return (
    <div className="mt-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Related Videos
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {videos.map((video) => (
          <a
            key={video.id}
            href={`/video/${video.id}`}
            className="group"
          >
            <Card hover className="overflow-hidden">
              <div className="aspect-video relative">
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 right-2">
                  <Badge emotion={video.dominantEmotion} size="sm" />
                </div>
              </div>
              <div className="p-3">
                <h3 className="font-medium text-gray-900 dark:text-white line-clamp-2 text-sm group-hover:text-primary-500 transition-colors">
                  {video.title}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {video.channelTitle}
                </p>
              </div>
            </Card>
          </a>
        ))}
      </div>
    </div>
  );
}

// Main Page Component
export default async function VideoPage({ params }: VideoPageProps) {
  const { id } = await params;

  let video: Video;
  let relatedVideos: LeaderboardEntry[] = [];

  try {
    video = await fetchVideo(id);
  } catch {
    notFound();
  }

  try {
    relatedVideos = await fetchRelatedVideos(id);
  } catch {
    // Related videos are optional, continue without them
  }

  // Get emotion counts for tabs
  const emotionCounts: Record<string, number> = {};
  EMOTION_KEYS.forEach((emotion) => {
    emotionCounts[emotion] = video.comments.filter(
      (c) => c.emotion && c.emotion.toUpperCase() === emotion
    ).length;
  });

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-background pb-12">
      <Container>
        {/* Hero Section */}
        <VideoHero video={video} />

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6 mt-8">
          {/* Left Column - Verdict & Chart */}
          <div className="lg:col-span-1 space-y-6">
            <AudienceVerdict video={video} />
            <EmotionBreakdown video={video} />
            <TranscriptLink video={video} />
          </div>

          {/* Right Column - Comments */}
          <div className="lg:col-span-2">
            <Card className="p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                Comments by Emotion
              </h2>
              <VideoPageClient
                comments={video.comments}
                emotionCounts={emotionCounts}
                highlightComments={video.highlightComments}
              />
            </Card>
          </div>
        </div>

        {/* Share Section */}
        <div className="mt-6">
          <ShareSection video={video} />
        </div>

        {/* Related Videos */}
        <RelatedVideos videos={relatedVideos} />
      </Container>
    </main>
  );
}
