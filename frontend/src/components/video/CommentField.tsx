'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Comment, formatCount } from '@/lib/api';
import { FIELD, layoutCommentField } from '@/lib/commentField';
import { getEmotionColor, getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';
import { useInView } from '@/hooks/use-in-view';
import Card from '@/components/ui/Card';

export interface CommentFieldProps {
  comments: Comment[];
}

const CommentField: React.FC<CommentFieldProps> = ({ comments }) => {
  const { ref, isInView } = useInView();
  const [sorted, setSorted] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const { dots, columns } = useMemo(() => layoutCommentField(comments), [comments]);
  const active = comments.find((c) => c.id === activeId);

  useEffect(() => {
    if (!isInView) return;
    const timer = setTimeout(() => setSorted(true), 900);
    return () => clearTimeout(timer);
  }, [isInView]);

  if (comments.length === 0) return null;

  return (
    <Card className="p-6 mt-8">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">The whole room</h2>
          <p className="text-sm text-muted-foreground">
            One dot per comment. Bigger means more likes.
          </p>
        </div>
        <button
          onClick={() => setSorted((s) => !s)}
          className="shrink-0 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
        >
          {sorted ? 'Unsort' : 'Sort by feeling'}
        </button>
      </div>

      <div ref={ref as React.RefObject<HTMLDivElement>} className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
          className="w-full min-w-[680px]"
          role="img"
          aria-label={columns.map((c) => `${getEmotionLabel(c.emotion)}: ${c.count}`).join(', ')}
          onMouseLeave={() => setActiveId(null)}
        >
          {dots.map((dot, i) => {
            const [x, y] = sorted ? dot.sorted : dot.scattered;
            return (
              <circle
                key={dot.id}
                r={dot.r}
                onMouseEnter={() => setActiveId(dot.id)}
                className="cursor-pointer motion-reduce:!transition-none"
                stroke={dot.id === activeId ? 'white' : 'transparent'}
                strokeWidth={2}
                style={{
                  transform: `translate(${x}px, ${y}px)`,
                  fill: sorted ? getEmotionColor(dot.emotion) : '#5b5b66',
                  transition: 'transform 1.1s cubic-bezier(.6,0,.15,1), fill .7s ease',
                  transitionDelay: `${(i % 40) * 14}ms`,
                }}
              />
            );
          })}
          {columns.map((column) => (
            <g
              key={column.emotion}
              textAnchor="middle"
              style={{ opacity: sorted ? 1 : 0, transition: 'opacity .5s ease .9s' }}
            >
              <text x={column.x} y={280} fontSize={18}>
                {getEmotionEmoji(column.emotion)}
              </text>
              <text x={column.x} y={304} fontSize={13} fill="var(--muted-foreground)">
                {getEmotionLabel(column.emotion)} {column.count}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <p className="mt-3 min-h-10 text-sm text-foreground line-clamp-2" aria-live="polite">
        {active ? (
          <>
            {getEmotionEmoji(active.emotion)} &ldquo;{active.text}&rdquo;{' '}
            <span className="text-muted-foreground">{formatCount(active.likeCount)} likes</span>
          </>
        ) : (
          <span className="text-muted-foreground">Hover a dot to read the comment.</span>
        )}
      </p>
    </Card>
  );
};

export default CommentField;
