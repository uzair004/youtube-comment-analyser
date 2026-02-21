import React from 'react'
import { BookOpen } from 'lucide-react'
import { TranscriptInsightsData } from '@/lib/api'
import { formatTimestamp } from '@/lib/utils'
import LockedPreviewCard from './LockedPreviewCard'

export interface TopicSegmentsProps {
  data: TranscriptInsightsData | null
  isPremium: boolean
}

export default function TopicSegments({ data, isPremium }: TopicSegmentsProps) {
  if (!data) return null

  const teaserContent = (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {data.topicSegmentCount ?? 0} topics identified
      </p>
      {/* Placeholder bars */}
      <div className="space-y-2">
        <div className="h-4 bg-muted rounded w-full" />
        <div className="h-4 bg-muted rounded w-2/3" />
        <div className="h-4 bg-muted rounded w-5/6" />
      </div>
    </div>
  )

  return (
    <LockedPreviewCard
      title="Topic Segments"
      icon={<BookOpen className="w-5 h-5 text-purple-400" />}
      isLocked={!isPremium}
      teaserContent={teaserContent}
    >
      {data.topicSegments && data.topicSegments.length > 0 ? (
        <div className="space-y-2">
          {data.topicSegments.map((segment, i) => (
            <div
              key={i}
              className="flex items-center gap-3 px-3 py-2 bg-muted rounded"
            >
              <span className="px-2 py-0.5 bg-card rounded text-xs font-mono text-muted-foreground shrink-0">
                {formatTimestamp(segment.start)}
              </span>
              <span className="text-sm text-foreground flex-1">{segment.topic}</span>
              <span className="text-xs text-muted-foreground shrink-0">
                {formatTimestamp(segment.end - segment.start)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No topic segments detected.</p>
      )}
    </LockedPreviewCard>
  )
}
