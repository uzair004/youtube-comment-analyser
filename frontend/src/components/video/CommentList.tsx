'use client';

import React, { useMemo } from 'react';
import Badge from '@/components/ui/Badge';
import { Comment } from '@/lib/api';
import { formatDate, formatCount } from '@/lib/api';
import { getEmotionColor } from '@/lib/emotions';

export interface CommentListProps {
  comments: Comment[];
  emotionFilter?: string | null;
  maxHeight?: string;
  highlightTopComment?: boolean;
  className?: string;
}

interface CommentItemProps {
  comment: Comment;
  isHighlighted?: boolean;
}

const CommentItem: React.FC<CommentItemProps> = ({ comment, isHighlighted = false }) => {
  const borderColor = getEmotionColor(comment.emotion);

  return (
    <div
      className={`
        p-4 rounded-lg border-l-4 transition-all
        ${isHighlighted
          ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-400'
          : 'bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700'
        }
      `}
      style={{ borderLeftColor: isHighlighted ? undefined : borderColor }}
    >
      {isHighlighted && (
        <div className="flex items-center gap-2 mb-2 text-yellow-600 dark:text-yellow-400 text-xs font-semibold uppercase tracking-wide">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
          Top Comment
        </div>
      )}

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
              <div className="w-6 h-6 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-xs font-medium text-gray-600 dark:text-gray-300">
                {comment.author.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="font-medium text-gray-900 dark:text-gray-100 text-sm truncate">
              {comment.author}
            </span>
            {comment.publishedAt && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {formatDate(comment.publishedAt)}
              </span>
            )}
          </div>

          <p className="text-gray-800 dark:text-gray-100 text-sm leading-relaxed whitespace-pre-wrap break-words">
            {comment.text}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <Badge emotion={comment.emotion} size="sm" />
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {(comment.certainty * 100).toFixed(0)}% confident
          </span>
        </div>
        <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
          </svg>
          <span className="text-xs font-medium">{formatCount(comment.likeCount)}</span>
        </div>
      </div>
    </div>
  );
};

const EmptyState: React.FC<{ emotionFilter?: string | null }> = ({ emotionFilter }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <svg
        className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
        No comments found
      </h3>
      <p className="text-gray-500 dark:text-gray-400 text-sm">
        {emotionFilter
          ? `No comments with "${emotionFilter}" emotion were detected.`
          : 'There are no comments to display for this video.'}
      </p>
    </div>
  );
};

const CommentList: React.FC<CommentListProps> = ({
  comments,
  emotionFilter = null,
  maxHeight = '600px',
  highlightTopComment = true,
  className = '',
}) => {
  // Filter comments by emotion if filter is provided
  const filteredComments = useMemo(() => {
    if (!emotionFilter) return comments;
    return comments.filter(
      (comment) => comment.emotion.toLowerCase() === emotionFilter.toLowerCase()
    );
  }, [comments, emotionFilter]);

  // Find the top comment (most likes)
  const topCommentId = useMemo(() => {
    if (!highlightTopComment || filteredComments.length === 0) return null;
    const topComment = [...filteredComments].sort((a, b) => b.likeCount - a.likeCount)[0];
    return topComment?.id;
  }, [filteredComments, highlightTopComment]);

  if (filteredComments.length === 0) {
    return <EmptyState emotionFilter={emotionFilter} />;
  }

  return (
    <div
      className={`overflow-y-auto ${className}`}
      style={{ maxHeight }}
    >
      <div className="space-y-3 pr-2">
        {filteredComments.map((comment) => (
          <CommentItem
            key={comment.id}
            comment={comment}
            isHighlighted={highlightTopComment && comment.id === topCommentId}
          />
        ))}
      </div>
    </div>
  );
};

export default CommentList;
