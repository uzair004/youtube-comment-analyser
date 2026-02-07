import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  EMOTIONS,
  LEADERBOARD_EMOTIONS,
  getEmotionColor,
  getEmotionEmoji,
  getLeaderboardLabel,
  isValidEmotion,
  EmotionKey,
} from '@/lib/emotions';
import EmotionLeaderboardClient from './EmotionLeaderboardClient';

// Generate static params for all emotions
export function generateStaticParams() {
  return LEADERBOARD_EMOTIONS.map((emotion) => ({
    emotion: emotion.toLowerCase(),
  }));
}

// Generate dynamic metadata for SEO
export async function generateMetadata({
  params,
}: {
  params: Promise<{ emotion: string }>;
}): Promise<Metadata> {
  const { emotion } = await params;
  const emotionKey = emotion.toUpperCase() as EmotionKey;

  if (!isValidEmotion(emotionKey)) {
    return {
      title: 'Not Found - CommentPulse',
    };
  }

  const label = getLeaderboardLabel(emotionKey);
  const emoji = getEmotionEmoji(emotionKey);

  return {
    title: `${label} Videos - CommentPulse`,
    description: `Discover the ${label.toLowerCase()} YouTube videos based on comment sentiment analysis. See which videos have the most ${EMOTIONS[emotionKey].label.toLowerCase()} comments.`,
    openGraph: {
      title: `${emoji} ${label} Videos - CommentPulse`,
      description: `Discover the ${label.toLowerCase()} YouTube videos based on comment sentiment analysis.`,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${emoji} ${label} Videos - CommentPulse`,
      description: `Discover the ${label.toLowerCase()} YouTube videos based on comment sentiment analysis.`,
    },
  };
}

export default async function EmotionLeaderboardPage({
  params,
}: {
  params: Promise<{ emotion: string }>;
}) {
  const { emotion } = await params;
  const emotionKey = emotion.toUpperCase() as EmotionKey;

  // Validate the emotion parameter
  if (!isValidEmotion(emotionKey)) {
    notFound();
  }

  const emotionData = EMOTIONS[emotionKey];

  return (
    <EmotionLeaderboardClient
      emotionKey={emotionKey}
      emotionData={emotionData}
    />
  );
}
