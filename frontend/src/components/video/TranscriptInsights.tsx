import React from 'react';
import { Video } from '@/lib/api';
import { FileText } from 'lucide-react';
import Card from '@/components/ui/Card';

export interface TranscriptInsightsProps {
  video: Video;
}

const TranscriptInsights: React.FC<TranscriptInsightsProps> = ({ video }) => {
  if (!video.hasTranscript) return null;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-900/30 rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">
              Transcript Insights
            </h3>
            <p className="text-sm text-muted-foreground">
              View detailed analysis of the video transcript
            </p>
          </div>
        </div>
        <a
          href={`/video/${video.id}/transcript`}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
        >
          View Insights
        </a>
      </div>
    </Card>
  );
};

export default TranscriptInsights;
