import { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    template: '%s | Crowdtone Blog',
    default: 'Blog - Crowdtone',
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
    title: 'Crowdtone Blog',
    description:
      'Discover the latest drama, funniest moments, and trending insights from YouTube comments.',
    type: 'website',
    siteName: 'Crowdtone',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Crowdtone Blog',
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
