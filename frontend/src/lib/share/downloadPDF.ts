import type { Video } from '@/lib/api';
import { getEmotionLabel } from '@/lib/emotions';

/**
 * Strip emoji and other non-ASCII symbols that jsPDF's default font can't render.
 */
function stripEmoji(str: string): string {
  return str
    .replace(/[\u{1F600}-\u{1F64F}]/gu, '')  // emoticons
    .replace(/[\u{1F300}-\u{1F5FF}]/gu, '')  // misc symbols & pictographs
    .replace(/[\u{1F680}-\u{1F6FF}]/gu, '')  // transport & map
    .replace(/[\u{1F1E0}-\u{1F1FF}]/gu, '')  // flags
    .replace(/[\u{2600}-\u{26FF}]/gu, '')     // misc symbols
    .replace(/[\u{2700}-\u{27BF}]/gu, '')     // dingbats
    .replace(/[\u{FE00}-\u{FE0F}]/gu, '')     // variation selectors
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, '')   // supplemental symbols
    .replace(/[\u{1FA00}-\u{1FA6F}]/gu, '')   // chess symbols
    .replace(/[\u{1FA70}-\u{1FAFF}]/gu, '')   // symbols extended-A
    .replace(/[\u{200D}]/gu, '')               // zero-width joiner
    .replace(/[\u{20E3}]/gu, '')               // combining enclosing keycap
    .replace(/[\u{E0020}-\u{E007F}]/gu, '')   // tags
    .replace(/\s{2,}/g, ' ')                   // collapse extra spaces from removals
    .trim();
}

/**
 * Generate and download a PDF report of video emotion analysis.
 */
export async function downloadPDF(video: Video): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();

  const total = Object.values(video.emotionScores).reduce(
    (sum, count) => sum + count,
    0
  );

  // Title
  doc.setFontSize(18);
  doc.text('Emotion Analysis Report', 14, 20);

  // Horizontal rule
  doc.setDrawColor(200);
  doc.line(14, 24, 196, 24);

  // Video info
  doc.setFontSize(11);
  doc.setTextColor(80);
  const titleLines = doc.splitTextToSize(stripEmoji(video.title), 170);
  doc.text(titleLines, 14, 32);
  let infoY = 32 + titleLines.length * 6;
  doc.text(`Channel: ${stripEmoji(video.channelTitle)}`, 14, infoY);
  infoY += 7;
  doc.text(`Analyzed: ${new Date(video.analyzedAt).toLocaleDateString()}`, 14, infoY);
  infoY += 7;
  doc.text(`Total comments analyzed: ${total}`, 14, infoY);

  // Dominant emotion
  let y = infoY + 14;
  doc.setFontSize(14);
  doc.setTextColor(0);
  doc.text('Dominant Emotion', 14, y);
  y += 8;
  doc.setFontSize(12);
  doc.setTextColor(60);
  const dominantLabel = getEmotionLabel(video.dominantEmotion);
  const dominantPct = total > 0
    ? ((video.emotionScores[video.dominantEmotion] / total) * 100).toFixed(1)
    : '0';
  doc.text(`${dominantLabel} (${dominantPct}%)`, 14, y);

  // Emotion breakdown
  y += 14;
  doc.setDrawColor(200);
  doc.line(14, y - 4, 196, y - 4);
  doc.setFontSize(14);
  doc.setTextColor(0);
  doc.text('Emotion Breakdown', 14, y);
  y += 8;

  doc.setFontSize(10);

  const sorted = Object.entries(video.emotionScores)
    .sort(([, a], [, b]) => b - a)
    .filter(([, count]) => count > 0);

  const maxCount = sorted.length > 0 ? sorted[0][1] : 1;

  for (const [emotion, count] of sorted) {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
    const label = getEmotionLabel(emotion);

    // Label
    doc.setTextColor(40);
    doc.text(`${label}`, 14, y);

    // Bar
    const barX = 60;
    const barMaxWidth = 90;
    const barWidth = (count / maxCount) * barMaxWidth;
    doc.setFillColor(100, 140, 200);
    doc.rect(barX, y - 3.5, barWidth, 4, 'F');

    // Percentage
    doc.setTextColor(80);
    doc.text(`${pct}% (${count})`, barX + barMaxWidth + 4, y);

    y += 7;
  }

  // Top comments section
  y += 6;
  if (y > 250) {
    doc.addPage();
    y = 20;
  }

  doc.setDrawColor(200);
  doc.line(14, y - 4, 196, y - 4);
  doc.setFontSize(14);
  doc.setTextColor(0);
  doc.text('Top Comments by Emotion', 14, y);
  y += 10;

  const highlightEntries = Object.entries(video.highlightComments || {});
  for (const [emotion, comment] of highlightEntries) {
    if (y > 255) {
      doc.addPage();
      y = 20;
    }
    const label = getEmotionLabel(emotion);

    // Emotion label
    doc.setFontSize(10);
    doc.setTextColor(40);
    doc.text(label, 14, y);
    y += 6;

    // Comment text
    doc.setFontSize(9);
    doc.setTextColor(80);
    const commentText = stripEmoji(comment.text);
    const lines = doc.splitTextToSize(`"${commentText}"`, 170);
    doc.text(lines, 14, y);
    y += lines.length * 4.5 + 3;

    // Attribution
    doc.setTextColor(120);
    doc.text(stripEmoji(`- ${comment.author} (${comment.likeCount} likes)`), 14, y);
    y += 10;
  }

  doc.save(`emotion-analysis-${video.id}.pdf`);
}
