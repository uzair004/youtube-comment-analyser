'use client';

import { Container } from '@/components/layout';
import StatCard from '@/components/home/StatCard';

interface StatsSectionProps {
  videosCount: string | number;
  commentsCount: string | number;
  dominantEmoji: string;
  dominantLabel: string;
  commentsCounterRef: React.RefObject<HTMLDivElement | null>;
}

export default function StatsSection({
  videosCount,
  commentsCount,
  dominantEmoji,
  dominantLabel,
  commentsCounterRef,
}: StatsSectionProps) {
  return (
    <section className="py-20 bg-gradient-to-r from-purple-500/5 via-background to-pink-500/5">
      <Container>
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-foreground">
            Trusted by Thousands
          </h2>
          <p className="text-muted-foreground text-lg">Real-time insights from across YouTube</p>
        </div>

        <div ref={commentsCounterRef} className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <StatCard
            value={videosCount}
            label="Videos Analyzed"
            icon={
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            }
          />
          <StatCard
            value={commentsCount}
            label="Comments Processed"
            icon={
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            }
          />
          <StatCard
            value={`${dominantEmoji} ${dominantLabel}`}
            label="Dominant Emotion This Week"
            icon={
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
          />
        </div>
      </Container>
    </section>
  );
}
