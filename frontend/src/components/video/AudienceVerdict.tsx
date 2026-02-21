import React from 'react';
import { Video } from '@/lib/api';
import { getEmotionColor, getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';
import Card from '@/components/ui/Card';

export interface AudienceVerdictProps {
  video: Video;
}

const AudienceVerdict: React.FC<AudienceVerdictProps> = ({ video }) => {
  const dominantEmoji = getEmotionEmoji(video.dominantEmotion);
  const dominantLabel = getEmotionLabel(video.dominantEmotion);
  const dominantColor = getEmotionColor(video.dominantEmotion);

  // Get top 3 emotions
  const topEmotions = Object.entries(video.emotionScores)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3);

  const total = Object.values(video.emotionScores).reduce((sum, count) => sum + count, 0);

  return (
    <Card className="p-6 md:p-8">
      <div className="text-center mb-6">
        <h2 className="text-xl font-bold text-foreground mb-2">
          Audience Verdict
        </h2>
        <p className="text-muted-foreground text-sm">
          How viewers emotionally responded to this video
        </p>
      </div>

      <div
        className="text-center py-8 rounded-xl mb-6"
        style={{ backgroundColor: `color-mix(in srgb, ${dominantColor} 10%, transparent)` }}
      >
        <div className="text-6xl mb-3">{dominantEmoji}</div>
        <h3
          className="text-2xl font-bold mb-2"
          style={{ color: dominantColor }}
        >
          Predominantly {dominantLabel}
        </h3>
        <p className="text-muted-foreground">
          {total > 0 ? ((video.emotionScores[video.dominantEmotion] / total) * 100).toFixed(1) : '0'}% of comments express this emotion
        </p>
      </div>

      <div className="flex justify-center gap-4 flex-wrap">
        {topEmotions.map(([emotion, count]) => (
          <div
            key={emotion}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted"
          >
            <span>{getEmotionEmoji(emotion)}</span>
            <span className="font-medium text-muted-foreground">
              {getEmotionLabel(emotion)}
            </span>
            <span className="text-sm text-muted-foreground">
              {total > 0 ? ((count / total) * 100).toFixed(0) : '0'}%
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
};

export default AudienceVerdict;
