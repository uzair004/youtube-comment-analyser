import { MetadataRoute } from 'next'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://commentpulse.com'

  // Static pages
  const staticPages = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/explore`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/compare`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/blog`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
  ] as MetadataRoute.Sitemap

  // Emotion leaderboard pages
  const emotions = ['joy', 'love', 'surprise', 'sadness', 'anger', 'fear', 'funny', 'educational', 'inspiring', 'questions', 'suggestions']
  const emotionPages: MetadataRoute.Sitemap = emotions.map(emotion => ({
    url: `${baseUrl}/explore/${emotion}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }))

  // Fetch videos and blog posts from API for dynamic pages
  // (commented out for now, can be enabled later)

  return [...staticPages, ...emotionPages]
}
