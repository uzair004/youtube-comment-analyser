import React from 'react';
import { Comment, formatDate, formatCount } from '@/lib/api';
import { getEmotionColor, getEmotionLabel } from '@/lib/emotions';
import Badge from '@/components/ui/Badge';
import { ThumbsUp } from 'lucide-react';

export interface TopCommentCardProps {
  comment: Comment;
  emotion: string;
}

const TopCommentCard: React.FC<TopCommentCardProps> = ({ comment, emotion }) => {
  const emotionColor = getEmotionColor(emotion);
  const emotionLabel = getEmotionLabel(emotion);

  return (
    <div
      className="p-5 rounded-xl border-2 shadow-lg relative mt-4"
      style={{
        borderColor: emotionColor,
        backgroundColor: `color-mix(in srgb, ${emotionColor} 8%, var(--card))`,
      }}
    >
      <span
        className="absolute -top-3 left-4 px-2.5 py-0.5 text-xs font-bold rounded-full uppercase tracking-wider"
        style={{ backgroundColor: emotionColor, color: 'white' }}
      >
        Top {emotionLabel}
      </span>

      <div className="flex items-start gap-3 mt-1">
        {comment.authorProfileImageUrl ? (
          <img
            src={comment.authorProfileImageUrl}
            alt={comment.author}
            className="w-8 h-8 rounded-full flex-shrink-0"
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium text-muted-foreground flex-shrink-0">
            {comment.author.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-foreground text-sm">
              {comment.author}
            </span>
            {comment.publishedAt && (
              <span className="text-xs text-muted-foreground">
                {formatDate(comment.publishedAt)}
              </span>
            )}
          </div>

          <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap break-words mb-3">
            {comment.text}
          </p>

          <div className="flex items-center gap-3">
            <Badge emotion={comment.emotion} size="sm" />
            <span className="text-xs text-muted-foreground">
              {(comment.certainty * 100).toFixed(0)}% confident
            </span>
            <div className="flex items-center gap-1 text-muted-foreground ml-auto">
              <ThumbsUp className="w-4 h-4" />
              <span className="text-xs font-medium">{formatCount(comment.likeCount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopCommentCard;
