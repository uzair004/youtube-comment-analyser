import type { Video } from '@/lib/api';

/**
 * Generate and download a CSV file from video comment data.
 * Includes UTF-8 BOM for Excel compatibility and proper quote escaping.
 */
export function downloadCSV(video: Video): void {
  const headers = ['Author', 'Comment', 'Emotion', 'Confidence', 'Likes'];

  const rows = video.comments.map((comment) => {
    // Escape quotes by doubling them, wrap text fields in quotes
    const escapedText = comment.text.replace(/"/g, '""');
    const escapedAuthor = comment.author.replace(/"/g, '""');

    return [
      `"${escapedAuthor}"`,
      `"${escapedText}"`,
      comment.emotion,
      comment.certainty.toFixed(2),
      String(comment.likeCount),
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');

  // Add UTF-8 BOM for proper Excel handling
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });

  // Create temporary anchor element for download
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `emotion-analysis-${video.id}.csv`;
  document.body.appendChild(link);
  link.click();

  // Clean up
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
