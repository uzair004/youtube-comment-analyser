import { Metadata } from 'next';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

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
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
