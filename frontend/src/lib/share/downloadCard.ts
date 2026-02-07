import { toPng } from 'html-to-image';
import download from 'downloadjs';

export interface DownloadOptions {
  quality?: number; // 0-1, default 1.0
  pixelRatio?: number; // For retina, default 2
  backgroundColor?: string; // Default '#ffffff'
}

export async function downloadReceiptCard(
  element: HTMLElement,
  filename: string,
  options: DownloadOptions = {}
): Promise<void> {
  const {
    quality = 1.0,
    pixelRatio = 2,
    backgroundColor = '#ffffff',
  } = options;

  try {
    const dataUrl = await toPng(element, {
      quality,
      pixelRatio,
      backgroundColor,
      // Skip cross-origin images that might fail
      skipFonts: false,
    });

    download(dataUrl, `${filename}.png`, 'image/png');
  } catch (error) {
    console.error('Failed to download receipt card:', error);
    throw new Error('Failed to generate image. Please try again.');
  }
}
