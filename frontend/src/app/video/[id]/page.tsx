import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { fetchVideo, formatCount, LeaderboardEntry, fetchRelatedVideos, fetchTranscriptInsights } from '@/lib/api';
import { getEmotionLabel, EMOTION_KEYS } from '@/lib/emotions';
import Container from '@/components/layout/Container';
import Card from '@/components/ui/Card';
import { VideoHero, CommentField, EmotionBreakdownCard, TranscriptInsights, RelatedVideos } from '@/components/video';
import { TranscriptKeyPoints, ToneAnalysis, CreatorCTAs, TopicSegments } from '@/components/premium';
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
      title: `${video.title} - Comment Analysis | Crowdtone`,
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
        type: 'article',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${video.title} - Comment Analysis`,
        description: `Dominant emotion: ${dominantEmotionLabel}. ${formatCount(video.stats.commentCount)} comments analyzed.`,
      },
    };
  } catch {
    return {
      title: 'Video Not Found | Crowdtone',
      description: 'The requested video analysis could not be found.',
    };
  }
}

// Main Page Component
export default async function VideoPage({ params }: VideoPageProps) {
  const { id } = await params;

  let video;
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

  // Check premium status server-side via cookie
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('accessToken')?.value

  // Fetch transcript insights (API returns teaser or full based on auth)
  let transcriptInsights = null
  if (video.hasTranscript) {
    try {
      transcriptInsights = await fetchTranscriptInsights(id, accessToken)
    } catch {
      // Transcript insights are optional, continue without them
    }
  }

  const isPremium = transcriptInsights?.premium ?? false

  // Compute emotion counts server-side
  const emotionCounts: Record<string, number> = {};
  EMOTION_KEYS.forEach((emotion) => {
    emotionCounts[emotion] = video.comments.filter(
      (c) => c.emotion && c.emotion.toUpperCase() === emotion
    ).length;
  });

  return (
    <main className="min-h-screen bg-background pb-12">
      <Container>
        {/* Combined hero -- full width, before sidebar+main split */}
        <VideoHero video={video} />

        <CommentField comments={video.comments} />

        {/* Sidebar + Main grid */}
        <div className="grid lg:grid-cols-3 gap-6 mt-8">
          {/* Left sidebar: Chart, Transcript */}
          <div className="lg:col-span-1 space-y-6">
            <EmotionBreakdownCard emotionScores={video.emotionScores} />
            {transcriptInsights && <TranscriptInsights video={video} />}
          </div>

          {/* Right: Comments */}
          <div className="lg:col-span-2">
            <Card className="p-6">
              <h2 className="text-xl font-bold text-foreground mb-6">
                Comments by Emotion
              </h2>
              <VideoPageClient
                comments={video.comments}
                emotionCounts={emotionCounts}
                highlightComments={video.highlightComments}
                video={video}
              />
            </Card>
          </div>
        </div>

        {/* Premium transcript insights sections -- full width below sidebar+comments grid */}
        {video.hasTranscript && transcriptInsights && (
          <div id="transcript" className="grid md:grid-cols-2 gap-6 mt-8 scroll-mt-20">
            <TranscriptKeyPoints data={transcriptInsights} isPremium={isPremium} />
            <ToneAnalysis data={transcriptInsights} isPremium={isPremium} />
            <CreatorCTAs data={transcriptInsights} isPremium={isPremium} />
            <TopicSegments data={transcriptInsights} isPremium={isPremium} />
          </div>
        )}

        {/* Related videos -- full width below everything */}
        <RelatedVideos videos={relatedVideos} />
      </Container>
    </main>
  );
}
