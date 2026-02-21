import { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    template: '%s | CommentPulse Blog',
    default: 'Blog - CommentPulse',
  },
  description:
    'Discover the latest drama, funniest moments, and trending insights from YouTube comments. Our AI-powered analysis reveals what viewers really think.',
  keywords: [
    'YouTube',
    'comments',
    'blog',
    'drama',
    'funny',
    'insights',
    'trends',
    'viral videos',
    'sentiment analysis',
    'comment analysis',
  ],
  openGraph: {
    title: 'CommentPulse Blog',
    description:
      'Discover the latest drama, funniest moments, and trending insights from YouTube comments.',
    type: 'website',
    siteName: 'CommentPulse',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CommentPulse Blog',
    description:
      'Discover the latest drama, funniest moments, and trending insights from YouTube comments.',
  },
  alternates: {
    types: {
      'application/rss+xml': '/blog/rss.xml',
    },
  },
};

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
