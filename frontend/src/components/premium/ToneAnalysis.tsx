import React from 'react'
import { Activity } from 'lucide-react'
import { TranscriptInsightsData } from '@/lib/api'
import { formatTimestamp } from '@/lib/utils'
import LockedPreviewCard from './LockedPreviewCard'

export interface ToneAnalysisProps {
  data: TranscriptInsightsData | null
  isPremium: boolean
}

export default function ToneAnalysis({ data, isPremium }: ToneAnalysisProps) {
  if (!data || !data.overallTone) return null

  const teaserContent = (
    <div className="space-y-3">
      {/* Overall tone is free */}
      <div className="inline-block px-3 py-1 bg-muted rounded-full text-sm font-medium text-foreground">
        {data.overallTone}
      </div>
      <p className="text-sm text-muted-foreground">
        {data.toneSegmentCount ?? 0} tone segments
      </p>
      {/* Placeholder bars */}
      <div className="space-y-2">
        <div className="h-4 bg-muted rounded w-full" />
        <div className="h-4 bg-muted rounded w-3/5" />
        <div className="h-4 bg-muted rounded w-4/5" />
      </div>
    </div>
  )

  return (
    <LockedPreviewCard
      title="Tone Analysis"
      icon={<Activity className="w-5 h-5 text-green-400" />}
      isLocked={!isPremium}
      teaserContent={teaserContent}
    >
      {/* Overall tone badge */}
      <div className="mb-4">
        <span className="inline-block px-3 py-1 bg-muted rounded-full text-sm font-medium text-foreground">
          {data.overallTone}
        </span>
      </div>

      {/* Tone segments timeline */}
      {data.toneSegments && data.toneSegments.length > 0 && (
        <div className="space-y-1">
          {data.toneSegments.map((segment, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 px-3 py-2 rounded ${
                i % 2 === 0 ? 'bg-muted' : 'bg-card'
              }`}
            >
              <span className="px-2 py-0.5 bg-card rounded text-xs font-mono text-muted-foreground shrink-0">
                {formatTimestamp(segment.start)} - {formatTimestamp(segment.end)}
              </span>
              <span className="text-sm text-foreground">{segment.tone}</span>
            </div>
          ))}
        </div>
      )}
    </LockedPreviewCard>
  )
}
