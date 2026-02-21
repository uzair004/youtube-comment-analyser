'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { Container } from '@/components/layout';
import { extractVideoId } from '@/lib/api';
import { useCountUp } from '@/hooks/use-count-up';
import { formatNumber } from '@/components/home/VideoCard';

interface HeroSectionProps {
  totalVideos?: number;
}

export default function HeroSection({ totalVideos }: HeroSectionProps) {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const videosCounter = useCountUp(totalVideos || 42847, 2000);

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
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api';
      const response = await fetch(`${apiUrl}/analyze/${videoId}`, { method: 'POST' });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to analyze video');
      }
      router.push(`/video/${videoId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <section id="hero" className="relative overflow-hidden bg-gradient-to-b from-purple-500/8 via-background to-background py-20 lg:py-28">
      {/* Primary radial glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/4 left-1/3 w-[400px] h-[400px] bg-pink-500/5 rounded-full blur-3xl" />
      </div>

      <Container className="relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          {/* Category pill */}
          <div className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1.5 text-sm text-muted-foreground mb-6">
            AI-Powered YouTube Comment Analysis
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            See Beyond{' '}
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
              Likes and Dislikes
            </span>
          </h1>

          {/* Subheadline */}
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            Instant emotion analysis for any YouTube video. Uncover what audiences
            truly feel — the drama, the love, and everything in between.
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
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </div>
              </div>
              <Button
                type="submit"
                size="lg"
                loading={isLoading}
                className="px-8 py-4 text-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg hover:shadow-xl transition-all duration-200"
              >
                {isLoading ? 'Analyzing...' : 'Analyze Video'}
              </Button>
            </div>
            {error && <p className="mt-3 text-red-500 text-sm">{error}</p>}
          </form>

          {/* Social proof */}
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span ref={videosCounter.ref}>
              <strong className="text-foreground">{formatNumber(videosCounter.count)}</strong> videos analyzed
              <span className="mx-1.5 text-border">&middot;</span>
              100% Free to start
            </span>
          </div>
        </div>
      </Container>
    </section>
  );
}
