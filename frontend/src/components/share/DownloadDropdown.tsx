'use client';

import React, { useState, useRef, useCallback } from 'react';
import type { Video } from '@/lib/api';
import { Download, Image, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { downloadReceiptCard } from '@/lib/share/downloadCard';
import { downloadCSV } from '@/lib/share/downloadCSV';
import { downloadPDF } from '@/lib/share/downloadPDF';
import { ReceiptCard } from './ReceiptCard';

export interface DownloadDropdownProps {
  video: Video;
  className?: string;
}

export const DownloadDropdown: React.FC<DownloadDropdownProps> = ({
  video,
  className = '',
}) => {
  const [isPngLoading, setIsPngLoading] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePngDownload = useCallback(async () => {
    if (!cardRef.current || isPngLoading) return;

    setIsPngLoading(true);
    try {
      await downloadReceiptCard(cardRef.current, `emotion-receipt-${video.id}`, {
        pixelRatio: 2,
      });
    } catch (err) {
      console.error('PNG download error:', err);
    } finally {
      setIsPngLoading(false);
    }
  }, [video.id, isPngLoading]);

  const handleCsvDownload = useCallback(() => {
    downloadCSV(video);
  }, [video]);

  const handlePdfDownload = useCallback(async () => {
    if (isPdfLoading) return;

    setIsPdfLoading(true);
    try {
      await downloadPDF(video);
    } catch (err) {
      console.error('PDF download error:', err);
    } finally {
      setIsPdfLoading(false);
    }
  }, [video, isPdfLoading]);

  return (
    <>
      {/* Hidden ReceiptCard for PNG capture */}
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

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={`px-4 py-2 bg-muted hover:bg-muted/80 rounded-lg text-muted-foreground font-medium transition-colors flex items-center gap-2 ${className}`}
          >
            <Download className="w-4 h-4" />
            Download
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem
            onClick={handlePngDownload}
            disabled={isPngLoading}
            className="cursor-pointer"
          >
            {isPngLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Image className="w-4 h-4" />
            )}
            <span>{isPngLoading ? 'Generating...' : 'PNG Image'}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={handlePdfDownload}
            disabled={isPdfLoading}
            className="cursor-pointer"
          >
            {isPdfLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            <span>{isPdfLoading ? 'Generating...' : 'PDF Report'}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={handleCsvDownload}
            className="cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>CSV Data</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
