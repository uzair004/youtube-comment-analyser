import React from 'react'
import { FileText } from 'lucide-react'
import { TranscriptInsightsData } from '@/lib/api'
import { formatTimestamp } from '@/lib/utils'
import LockedPreviewCard from './LockedPreviewCard'

export interface TranscriptKeyPointsProps {
  data: TranscriptInsightsData | null
  isPremium: boolean
}

export default function TranscriptKeyPoints({ data, isPremium }: TranscriptKeyPointsProps) {
  if (!data) return null

  const teaserContent = (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {data.keyPointCount ?? 0} key points identified
      </p>
      {/* Placeholder bars simulating content */}
      <div className="space-y-2">
        <div className="h-4 bg-muted rounded w-full" />
        <div className="h-4 bg-muted rounded w-4/5" />
        <div className="h-4 bg-muted rounded w-3/4" />
      </div>
    </div>
  )

  return (
    <LockedPreviewCard
      title="Key Points"
      icon={<FileText className="w-5 h-5 text-blue-400" />}
      isLocked={!isPremium}
      teaserContent={teaserContent}
    >
      {/* Key points list */}
      {data.keyPoints && data.keyPoints.length > 0 && (
        <div className="space-y-3">
          {data.keyPoints.map((point, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className="px-2 py-0.5 bg-muted rounded text-xs font-mono text-muted-foreground shrink-0 mt-0.5">
                {formatTimestamp(point.timestamp)}
              </span>
              <p className="text-sm text-foreground">{point.text}</p>
            </div>
          ))}
        </div>
      )}

      {/* Viewer Takeaways subsection */}
      {data.viewerTakeaways && data.viewerTakeaways.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-semibold text-foreground mb-2">
            Viewer Takeaways
          </h4>
          <ul className="list-disc list-inside space-y-1">
            {data.viewerTakeaways.map((takeaway, i) => (
              <li key={i} className="text-sm text-muted-foreground">
                {takeaway}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* References subsection */}
      {data.references && data.references.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-semibold text-foreground mb-2">
            References Mentioned
          </h4>
          <ul className="list-disc list-inside space-y-1">
            {data.references.map((ref, i) => (
              <li key={i} className="text-sm text-muted-foreground">
                {ref}
              </li>
            ))}
          </ul>
        </div>
      )}
    </LockedPreviewCard>
  )
}
