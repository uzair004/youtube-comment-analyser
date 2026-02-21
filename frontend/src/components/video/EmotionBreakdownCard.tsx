import React from 'react';
import Card from '@/components/ui/Card';
import EmotionChart from '@/components/emotion/EmotionChart';

export interface EmotionBreakdownCardProps {
  emotionScores: Record<string, number>;
}

const EmotionBreakdownCard: React.FC<EmotionBreakdownCardProps> = ({ emotionScores }) => {
  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold text-foreground mb-6">
        Emotion Distribution
      </h2>
      <EmotionChart emotionScores={emotionScores} />
    </Card>
  );
};

export default EmotionBreakdownCard;
