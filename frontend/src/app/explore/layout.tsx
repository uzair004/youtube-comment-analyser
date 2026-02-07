import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Explore Video Leaderboards - CommentPulse',
  description:
    'Discover YouTube videos ranked by comment sentiment. Browse the funniest, most loved, controversial, educational, and inspiring videos based on real comment analysis.',
  keywords: [
    'YouTube',
    'video leaderboard',
    'comment analysis',
    'sentiment analysis',
    'funniest videos',
    'controversial videos',
    'educational videos',
  ],
  openGraph: {
    title: 'Explore Video Leaderboards - CommentPulse',
    description:
      'Discover YouTube videos ranked by comment sentiment. Find the most emotional, educational, or entertaining content.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Explore Video Leaderboards - CommentPulse',
    description:
      'Discover YouTube videos ranked by comment sentiment. Find the most emotional, educational, or entertaining content.',
  },
};

export default function ExploreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
