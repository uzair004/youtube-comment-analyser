'use client';

import React, { useState, useMemo } from 'react';
import { Comment, Video } from '@/lib/api';
import { EMOTION_KEYS } from '@/lib/emotions';
import { EmotionPillFilter, TopCommentCard, CommentList } from '@/components/video';

interface VideoPageClientProps {
  comments: Comment[];
  emotionCounts: Record<string, number>;
  highlightComments: Record<string, Comment>;
  video: Video;
}

const VideoPageClient: React.FC<VideoPageClientProps> = ({
  comments,
  emotionCounts,
  highlightComments,
  video,
}) => {
  const [activeTab, setActiveTab] = useState<string | null>(null);

  // Filter emotions that have comments
  const availableEmotions = useMemo(() => {
    return EMOTION_KEYS.filter((emotion) => emotionCounts[emotion] > 0);
  }, [emotionCounts]);

  // Sort emotions by count, map to pill filter format
  const sortedEmotions = useMemo(() => {
    return [...availableEmotions]
      .sort((a, b) => emotionCounts[b] - emotionCounts[a])
      .map((emotion) => ({ key: emotion, count: emotionCounts[emotion] }));
  }, [availableEmotions, emotionCounts]);

  const totalComments = comments.length;

  return (
    <div>
      {/* Emotion pill filter */}
      <EmotionPillFilter
        emotions={sortedEmotions}
        activeFilter={activeTab}
        onFilter={setActiveTab}
        totalCount={totalComments}
      />

      {/* Top comment card when emotion filter is active */}
      {activeTab && highlightComments[activeTab] && (
        <TopCommentCard
          comment={highlightComments[activeTab]}
          emotion={activeTab}
        />
      )}

      {/* Comment list in scrollable container */}
      <div className={activeTab && highlightComments[activeTab] ? 'mt-6' : ''}>
        <CommentList
          comments={comments}
          emotionFilter={activeTab}
          maxHeight="480px"
          highlightTopComment={!activeTab}
        />
      </div>
    </div>
  );
};

export default VideoPageClient;
