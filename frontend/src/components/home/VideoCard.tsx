'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Card, Badge, Skeleton } from '@/components/ui';
import { LeaderboardVideo } from '@/lib/api';

export function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toLocaleString();
}

export default function VideoCard({
  video,
  rank,
  fluid = false,
}: {
  video: LeaderboardVideo;
  rank?: number;
  /** Fill the grid cell instead of using the fixed carousel width */
  fluid?: boolean;
}) {
  const router = useRouter();

  return (
    <Card
      hover
      className={`group overflow-hidden flex-shrink-0 ${fluid ? 'w-full' : 'w-[300px]'}`}
      onClick={() => router.push(`/video/${video.videoId}`)}
    >
      <div className="relative aspect-video bg-muted overflow-hidden">
        {rank && (
          <div className="absolute top-2 left-2 z-10 bg-black/70 text-white px-2 py-1 rounded-md text-sm font-bold">
            #{rank}
          </div>
        )}
        <Image
          src={video.thumbnailUrl || `https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`}
          alt={video.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          sizes="(max-width: 640px) 100vw, 420px"
        />
        <div className="absolute bottom-2 right-2">
          <Badge emotion={video.dominantEmotion} size="sm" />
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-purple-400 transition-colors">
          {video.title}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">{video.channelName}</p>
        {video.commentCount && (
          <p className="text-xs text-muted-foreground mt-2">
            {formatNumber(video.commentCount)} comments analyzed
          </p>
        )}
      </div>
    </Card>
  );
}

export function VideoCardSkeleton() {
  return (
    <div className="min-w-[280px] max-w-[320px] flex-shrink-0 bg-card rounded-xl shadow-md overflow-hidden">
      <Skeleton variant="rectangular" className="aspect-video w-full" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}
