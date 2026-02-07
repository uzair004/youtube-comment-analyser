interface ShareParams {
  url: string;
  title: string;
  description?: string;
}

export const socialShareUrls = {
  twitter: ({ url, title }: ShareParams): string =>
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,

  linkedin: ({ url }: ShareParams): string =>
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,

  facebook: ({ url }: ShareParams): string =>
    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,

  // Note: Discord doesn't have share intents - users paste link and OG preview appears automatically
};

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}
