'use client';

import React, { useState, useRef, useCallback } from 'react';
import type { Video } from '@/lib/api';
import { downloadReceiptCard } from '@/lib/share/downloadCard';
import { ReceiptCard } from './ReceiptCard';

export interface DownloadButtonProps {
  video: Video;
  className?: string;
}

export const DownloadButton: React.FC<DownloadButtonProps> = ({
  video,
  className = '',
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleDownload = useCallback(async () => {
    if (!cardRef.current || isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      await downloadReceiptCard(
        cardRef.current,
        `emotion-receipt-${video.id}`,
        { pixelRatio: 2 }
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Download failed';
      setError(message);
      console.error('Download error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [video.id, isLoading]);

  return (
    <>
      {/* Hidden ReceiptCard for capture - positioned off-screen */}
      <div
        style={{
          position: 'fixed',
          left: '-9999px',
          top: '0',
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        <ReceiptCard ref={cardRef} video={video} />
      </div>

      {/* Download button */}
      <button
        onClick={handleDownload}
        disabled={isLoading}
        className={`
          inline-flex items-center gap-2
          px-4 py-2
          bg-gray-900 dark:bg-white
          text-white dark:text-gray-900
          font-medium text-sm
          rounded-lg
          hover:bg-gray-800 dark:hover:bg-gray-100
          transition-colors
          disabled:opacity-50 disabled:cursor-not-allowed
          ${className}
        `.trim()}
      >
        {isLoading ? (
          <>
            {/* Spinner */}
            <svg
              className="w-4 h-4 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            <span>Generating...</span>
          </>
        ) : (
          <>
            {/* Download icon */}
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            <span>Download Receipt</span>
          </>
        )}
      </button>

      {/* Error message */}
      {error && (
        <p className="mt-2 text-sm text-red-500" role="alert">
          {error}
        </p>
      )}
    </>
  );
};
