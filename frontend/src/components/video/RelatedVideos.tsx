import React from 'react';
import { LeaderboardEntry } from '@/lib/api';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';

export interface RelatedVideosProps {
  videos: LeaderboardEntry[];
}

const RelatedVideos: React.FC<RelatedVideosProps> = ({ videos }) => {
  if (!videos || videos.length === 0) return null;

  return (
    <div className="mt-12">
      <h2 className="text-2xl font-bold text-foreground mb-6">
        Similar comment sections
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {videos.map((video) => (
          <a
            key={video.id}
            href={`/video/${video.id}`}
            className="group"
          >
            <Card hover className="overflow-hidden">
              <div className="aspect-video relative">
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 right-2">
                  <Badge emotion={video.dominantEmotion} size="sm" />
                </div>
              </div>
              <div className="p-3">
                <h3 className="font-medium text-foreground line-clamp-2 text-sm group-hover:text-primary-500 transition-colors">
                  {video.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {video.channelTitle}
                </p>
              </div>
            </Card>
          </a>
        ))}
      </div>
    </div>
  );
};

export default RelatedVideos;
