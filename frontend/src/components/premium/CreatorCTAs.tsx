import React from 'react'
import { Megaphone, ArrowRight } from 'lucide-react'
import { TranscriptInsightsData } from '@/lib/api'
import LockedPreviewCard from './LockedPreviewCard'

export interface CreatorCTAsProps {
  data: TranscriptInsightsData | null
  isPremium: boolean
}

export default function CreatorCTAs({ data, isPremium }: CreatorCTAsProps) {
  if (!data) return null

  const teaserContent = (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {data.creatorCTACount ?? 0} CTAs detected
      </p>
      {/* Placeholder bars */}
      <div className="space-y-2">
        <div className="h-4 bg-muted rounded w-full" />
        <div className="h-4 bg-muted rounded w-3/4" />
        <div className="h-4 bg-muted rounded w-5/6" />
      </div>
    </div>
  )

  return (
    <LockedPreviewCard
      title="Creator Calls-to-Action"
      icon={<Megaphone className="w-5 h-5 text-orange-400" />}
      isLocked={!isPremium}
      teaserContent={teaserContent}
    >
      {data.creatorCTAs && data.creatorCTAs.length > 0 ? (
        <div className="space-y-2">
          {data.creatorCTAs.map((cta, i) => (
            <div
              key={i}
              className="flex items-center gap-3 px-3 py-2 bg-muted rounded"
            >
              <ArrowRight className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="text-sm text-foreground">{cta}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No CTAs detected in this video.</p>
      )}
    </LockedPreviewCard>
  )
}
