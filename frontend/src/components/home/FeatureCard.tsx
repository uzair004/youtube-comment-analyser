import { Lock } from 'lucide-react';
import { Card } from '@/components/ui';

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  locked?: boolean;
  gradient?: boolean;
}

export default function FeatureCard({
  icon,
  title,
  description,
  locked = false,
  gradient = false,
}: FeatureCardProps) {
  return (
    <Card
      hover
      className={`relative p-6 ${gradient ? 'border-l-2 border-l-purple-500' : ''}`}
    >
      {locked && (
        <div className="absolute top-4 right-4 flex items-center gap-1 text-xs text-muted-foreground">
          <Lock className="size-3" />
          <span>(Pro)</span>
        </div>
      )}
      <div
        className={`inline-flex items-center justify-center size-10 rounded-lg mb-4 ${
          gradient
            ? 'bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-purple-400'
            : 'bg-muted text-muted-foreground'
        }`}
      >
        {icon}
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </Card>
  );
}
