'use client';

import React, { useState, useMemo } from 'react';
import { Comment } from '@/lib/api';
import { getEmotionColor, getEmotionEmoji, getEmotionLabel, EMOTION_KEYS, EmotionKey } from '@/lib/emotions';
import CommentList from '@/components/video/CommentList';

interface VideoPageClientProps {
  comments: Comment[];
  emotionCounts: Record<string, number>;
  highlightComments: Record<string, Comment>;
}

const VideoPageClient: React.FC<VideoPageClientProps> = ({
  comments,
  emotionCounts,
  highlightComments,
}) => {
  const [activeTab, setActiveTab] = useState<string | null>(null);

  // Filter emotions that have comments
  const availableEmotions = useMemo(() => {
    return EMOTION_KEYS.filter((emotion) => emotionCounts[emotion] > 0);
  }, [emotionCounts]);

  // Sort emotions by count
  const sortedEmotions = useMemo(() => {
    return [...availableEmotions].sort(
      (a, b) => emotionCounts[b] - emotionCounts[a]
    );
  }, [availableEmotions, emotionCounts]);

  const totalComments = comments.length;

  return (
    <div>
      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab(null)}
          className={`
            px-4 py-2 rounded-full text-sm font-medium transition-all
            ${activeTab === null
              ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            }
          `}
        >
          All ({totalComments})
        </button>

        {sortedEmotions.map((emotion) => {
          const color = getEmotionColor(emotion);
          const emoji = getEmotionEmoji(emotion);
          const label = getEmotionLabel(emotion);
          const count = emotionCounts[emotion];
          const isActive = activeTab === emotion;

          return (
            <button
              key={emotion}
              onClick={() => setActiveTab(emotion)}
              className={`
                px-4 py-2 rounded-full text-sm font-medium transition-all
                flex items-center gap-1.5
              `}
              style={{
                backgroundColor: isActive ? color : `${color}15`,
                color: isActive ? 'white' : color,
              }}
            >
              <span>{emoji}</span>
              <span>{label}</span>
              <span
                className={`
                  px-1.5 py-0.5 rounded-full text-xs
                  ${isActive ? 'bg-white/20' : 'bg-black/10'}
                `}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Highlight Comment */}
      {activeTab && highlightComments[activeTab] && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">{getEmotionEmoji(activeTab)}</span>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Top {getEmotionLabel(activeTab)} Comment
            </h3>
          </div>
          <div
            className="p-4 rounded-xl border-2"
            style={{
              borderColor: getEmotionColor(activeTab),
              backgroundColor: `${getEmotionColor(activeTab)}10`,
            }}
          >
            <p className="text-gray-800 dark:text-gray-200 mb-2">
              {highlightComments[activeTab].text}
            </p>
            <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
              <span>{highlightComments[activeTab].author}</span>
              <span className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                </svg>
                {highlightComments[activeTab].likeCount}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Comment List */}
      <CommentList
        comments={comments}
        emotionFilter={activeTab}
        maxHeight="500px"
        highlightTopComment={!activeTab}
      />
    </div>
  );
};

export default VideoPageClient;
