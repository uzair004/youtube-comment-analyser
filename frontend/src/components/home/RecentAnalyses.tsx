'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { SkeletonTransition } from '@/components/ui/skeleton-transition';
import { Container } from '@/components/layout';
import VideoCard, { VideoCardSkeleton } from '@/components/home/VideoCard';
import { fetchRecentVideos, LeaderboardVideo } from '@/lib/api';

function RecentSkeletons() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <VideoCardSkeleton key={i} />
      ))}
    </div>
  );
}

export default function RecentAnalyses() {
  const [recentVideos, setRecentVideos] = useState<LeaderboardVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadRecent() {
      try {
        const videos = await fetchRecentVideos(6);
        setRecentVideos(videos);
      } catch (err) {
        console.error('Error fetching recent videos:', err);
        setRecentVideos([]);
      } finally {
        setIsLoading(false);
      }
    }
    loadRecent();
  }, []);

  return (
    <section className="py-16 bg-gradient-to-b from-background via-indigo-500/3 to-background">
      <Container>
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Clock className="size-6 text-indigo-400" />
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
              Recently Analyzed
            </h2>
          </div>
          {!isLoading && recentVideos.length > 0 && (
            <Link
              href="/explore"
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              View all &rarr;
            </Link>
          )}
        </div>

        <SkeletonTransition
          isLoading={isLoading}
          skeleton={<RecentSkeletons />}
        >
          {recentVideos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentVideos.map((video) => (
                <VideoCard key={video.videoId} video={video} fluid />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="&#127916;"
              title="No Recent Analyses"
              description="Paste a YouTube URL above to analyze your first video!"
              action={{ label: 'Analyze a Video', href: '#hero' }}
            />
          )}
        </SkeletonTransition>
      </Container>
    </section>
  );
}
