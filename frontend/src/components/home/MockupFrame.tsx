'use client';

import { EmotionChart } from '@/components/emotion';
import { Badge } from '@/components/ui';

const MOCK_EMOTION_SCORES: Record<string, number> = {
  JOY: 342,
  LOVE: 218,
  FUNNY: 187,
  ANGER: 95,
  SADNESS: 64,
  INSPIRING: 52,
  SURPRISE: 38,
  FEAR: 12,
};

interface MockupFrameProps {
  variant: 'browser' | 'card';
  className?: string;
}

function BrowserFrame({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-xl overflow-hidden border border-border shadow-2xl ${className}`}>
      {/* Title bar */}
      <div className="bg-zinc-900 px-4 py-3 flex items-center gap-3">
        <div className="flex gap-1.5">
          <span className="size-3 rounded-full bg-red-500" />
          <span className="size-3 rounded-full bg-yellow-500" />
          <span className="size-3 rounded-full bg-green-500" />
        </div>
        <div className="flex-1 mx-4">
          <div className="bg-zinc-800 rounded-md px-3 py-1 text-xs text-zinc-400 text-center truncate">
            commentpulse.app/video/dQw4w9WgXcQ
          </div>
        </div>
      </div>

      {/* Content area */}
      <div className="bg-background p-6 grid md:grid-cols-2 gap-6">
        {/* Left: Audience Verdict */}
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Audience Verdict
          </h4>
          <div className="flex items-center gap-4">
            <span className="text-5xl">😊</span>
            <div>
              <p className="text-xl font-bold text-foreground">Joyful</p>
              <p className="text-sm text-muted-foreground">34.2% of comments</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge emotion="JOY" size="sm" />
            <Badge emotion="LOVE" size="sm" />
            <Badge emotion="FUNNY" size="sm" />
          </div>
        </div>

        {/* Right: Emotion Chart */}
        <div>
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Emotion Breakdown
          </h4>
          <EmotionChart
            emotionScores={MOCK_EMOTION_SCORES}
            animated={false}
            showLabels={true}
            maxBars={4}
            simplified={false}
          />
        </div>
      </div>
    </div>
  );
}

function CardFrame({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-card rounded-xl shadow-md border border-border p-5 ${className}`}>
      <EmotionChart
        emotionScores={MOCK_EMOTION_SCORES}
        animated={false}
        showLabels={true}
        maxBars={4}
        simplified={false}
      />
    </div>
  );
}

export default function MockupFrame({ variant, className = '' }: MockupFrameProps) {
  if (variant === 'browser') {
    return <BrowserFrame className={className} />;
  }
  return <CardFrame className={className} />;
}
