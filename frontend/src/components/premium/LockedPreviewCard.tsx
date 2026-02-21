import React from 'react'
import Card from '@/components/ui/Card'
import { Lock, Sparkles } from 'lucide-react'
import Link from 'next/link'

export interface LockedPreviewCardProps {
  title: string
  icon: React.ReactNode
  isLocked: boolean
  teaserContent?: React.ReactNode
  children: React.ReactNode
}

export default function LockedPreviewCard({
  title,
  icon,
  isLocked,
  teaserContent,
  children,
}: LockedPreviewCardProps) {
  return (
    <Card className="p-6 relative overflow-hidden">
      {/* Title bar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="font-semibold text-foreground">{title}</h3>
        </div>
        {isLocked && (
          <Lock className="w-4 h-4 text-muted-foreground" />
        )}
      </div>

      {isLocked ? (
        <div className="relative min-h-[180px]">
          {/* Blurred teaser content */}
          <div className="blur-sm select-none pointer-events-none">
            {teaserContent}
          </div>

          {/* Gradient overlay with CTA */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-card/80 to-card flex flex-col items-center justify-center gap-3">
            <Sparkles className="w-8 h-8 text-yellow-500" />
            <p className="font-semibold text-foreground">Premium Feature</p>
            <p className="text-sm text-muted-foreground text-center">
              Unlock with a paid subscription
            </p>
            <Link
              href="/pricing"
              className="mt-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors text-sm"
            >
              Upgrade Now
            </Link>
          </div>
        </div>
      ) : (
        <div>{children}</div>
      )}
    </Card>
  )
}
