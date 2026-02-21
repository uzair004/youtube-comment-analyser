import React from 'react';
import { Comment, formatDate, formatCount } from '@/lib/api';
import { getEmotionColor } from '@/lib/emotions';
import Badge from '@/components/ui/Badge';
import { ThumbsUp } from 'lucide-react';

export interface CommentCardProps {
  comment: Comment;
}

const CommentCard: React.FC<CommentCardProps> = ({ comment }) => {
  const borderColor = getEmotionColor(comment.emotion);

  return (
    <div
      className="p-4 rounded-lg border-l-4 bg-card hover:bg-muted transition-all"
      style={{ borderLeftColor: borderColor }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {comment.authorProfileImageUrl ? (
              <img
                src={comment.authorProfileImageUrl}
                alt={comment.author}
                className="w-6 h-6 rounded-full"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground">
                {comment.author.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="font-medium text-foreground text-sm truncate">
              {comment.author}
            </span>
            {comment.publishedAt && (
              <span className="text-xs text-muted-foreground">
                {formatDate(comment.publishedAt)}
              </span>
            )}
          </div>

          <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap break-words">
            {comment.text}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 pt-2 border-t border-border">
        <div className="flex items-center gap-3">
          <Badge emotion={comment.emotion} size="sm" />
          <span className="text-xs text-muted-foreground">
            {(comment.certainty * 100).toFixed(0)}% confident
          </span>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <ThumbsUp className="w-4 h-4" />
          <span className="text-xs font-medium">{formatCount(comment.likeCount)}</span>
        </div>
      </div>
    </div>
  );
};

export default CommentCard;
