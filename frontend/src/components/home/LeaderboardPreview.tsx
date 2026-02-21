'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui';
import { EmptyState } from '@/components/ui/empty-state';
import { SkeletonTransition } from '@/components/ui/skeleton-transition';
import { Container } from '@/components/layout';
import Carousel from '@/components/home/Carousel';
import VideoCard, { VideoCardSkeleton } from '@/components/home/VideoCard';
import { LeaderboardVideo } from '@/lib/api';

interface LeaderboardPreviewProps {
  trending: LeaderboardVideo[];
  favorites: LeaderboardVideo[];
  isLoading: boolean;
}

function CarouselSkeletons() {
  return (
    <Carousel>
      {[...Array(5)].map((_, i) => (
        <VideoCardSkeleton key={i} />
      ))}
    </Carousel>
  );
}

export default function LeaderboardPreview({
  trending,
  favorites,
  isLoading,
}: LeaderboardPreviewProps) {
  return (
    <section className="py-16 bg-gradient-to-br from-orange-500/5 via-background to-pink-500/5">
      <Container>
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-foreground">
            Discover What&apos;s Trending
          </h2>
          <p className="text-muted-foreground text-lg">
            Browse the internet&apos;s most talked-about videos, ranked by emotion.
          </p>
        </div>

        {/* Trending Drama */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="text-2xl">&#128293;</span>
              <h3 className="text-2xl font-bold text-foreground">Trending Drama</h3>
            </div>
            <Link
              href="/explore"
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              View all &rarr;
            </Link>
          </div>

          <SkeletonTransition
            isLoading={isLoading}
            skeleton={<CarouselSkeletons />}
          >
            {trending.length > 0 ? (
              <Carousel>
                {trending.map((video, index) => (
                  <VideoCard key={video.videoId} video={video} rank={index + 1} />
                ))}
              </Carousel>
            ) : (
              <EmptyState
                icon="&#128293;"
                title="No Trending Videos Yet"
                description="Be the first to analyze a video and see it climb the charts!"
                action={{ label: 'Analyze a Video', href: '#hero' }}
              />
            )}
          </SkeletonTransition>
        </div>

        {/* Internet's Favorites */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="text-2xl">&#10084;&#65039;</span>
              <h3 className="text-2xl font-bold text-foreground">Internet&apos;s Favorites</h3>
            </div>
            <Link
              href="/explore"
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              View all &rarr;
            </Link>
          </div>

          <SkeletonTransition
            isLoading={isLoading}
            skeleton={<CarouselSkeletons />}
          >
            {favorites.length > 0 ? (
              <Carousel>
                {favorites.map((video, index) => (
                  <VideoCard key={video.videoId} video={video} rank={index + 1} />
                ))}
              </Carousel>
            ) : (
              <EmptyState
                icon="&#10084;&#65039;"
                title="No Favorites Yet"
                description="Discover videos the internet loves by analyzing more content!"
                action={{ label: 'Explore Videos', href: '/explore' }}
              />
            )}
          </SkeletonTransition>
        </div>

        {/* Explore CTA */}
        <div className="text-center">
          <Link
            href="/explore"
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            Explore All Videos
          </Link>
        </div>
      </Container>
    </section>
  );
}
