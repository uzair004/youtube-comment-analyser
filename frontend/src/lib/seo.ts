/**
 * SEO helper utilities for YouTube Comment Analyzer
 */

import { Metadata } from 'next'
import { Video } from './api'

// Types for blog posts (matching the definition in blog/[slug]/page.tsx)
export interface BlogPost {
  id: string
  slug: string
  title: string
  excerpt: string
  content: string
  featuredImage: string
  category: 'drama' | 'funny' | 'insights' | 'trends'
  publishedAt: string
  updatedAt?: string
  readTime: number
  views?: number
  author?: {
    name: string
    avatar?: string
  }
  tags?: string[]
}

// Structured data types
export type StructuredDataType = 'video' | 'article' | 'website' | 'organization' | 'breadcrumb'

export interface BreadcrumbItem {
  name: string
  url: string
}

export interface OrganizationData {
  name: string
  url: string
  logo?: string
  sameAs?: string[]
}

// Site configuration
const SITE_NAME = 'CommentPulse'
const DEFAULT_DESCRIPTION = 'Instant emotion analysis for any YouTube video. Discover drama, find gems, understand your audience with AI-powered comment sentiment analysis.'

/**
 * Gets the base URL for the site
 * @returns The base URL string
 */
export function getBaseUrl(): string {
  return process.env.NEXT_PUBLIC_BASE_URL || 'https://commentpulse.com'
}

/**
 * Returns the canonical URL for a given path
 * @param path - The path to generate canonical URL for (e.g., '/blog/my-post')
 * @returns The full canonical URL
 */
export function getCanonicalUrl(path: string = ''): string {
  const baseUrl = getBaseUrl()
  // Ensure path starts with / if provided
  const normalizedPath = path && !path.startsWith('/') ? `/${path}` : path
  // Remove trailing slash from path for consistency
  const cleanPath = normalizedPath.replace(/\/$/, '')
  return `${baseUrl}${cleanPath}`
}

/**
 * Generates metadata for video analysis pages
 * @param video - The video data object
 * @returns Next.js Metadata object
 */
export function generateVideoMetadata(video: Video): Metadata {
  const baseUrl = getBaseUrl()
  const videoUrl = `${baseUrl}/video/${video.id}`

  // Create a compelling title
  const title = `${video.title} - Comment Analysis | ${SITE_NAME}`

  // Create description from video data
  const emotionSummary = video.emotionBreakdown
    .slice(0, 3)
    .map(e => `${e.emotion.toLowerCase()} (${e.percentage}%)`)
    .join(', ')
  const description = `Emotion analysis of "${video.title}" by ${video.channelTitle}. Top emotions: ${emotionSummary}. ${video.stats.commentCount.toLocaleString()} comments analyzed.`

  // Keywords based on video content
  const keywords = [
    'YouTube comment analysis',
    'emotion analysis',
    video.channelTitle,
    video.dominantEmotion.toLowerCase(),
    'sentiment analysis',
    'video comments',
    ...video.emotionBreakdown.slice(0, 5).map(e => e.emotion.toLowerCase()),
  ]

  return {
    title,
    description,
    keywords,
    openGraph: {
      title: `${video.title} - Comment Analysis`,
      description,
      type: 'website',
      url: videoUrl,
      siteName: SITE_NAME,
      images: [
        {
          url: video.thumbnailUrlHigh || video.thumbnailUrl,
          width: 1280,
          height: 720,
          alt: video.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${video.title} - Comment Analysis`,
      description,
      images: [video.thumbnailUrlHigh || video.thumbnailUrl],
    },
    alternates: {
      canonical: videoUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

/**
 * Generates metadata for blog post pages
 * @param post - The blog post data object
 * @returns Next.js Metadata object
 */
export function generateBlogMetadata(post: BlogPost): Metadata {
  const baseUrl = getBaseUrl()
  const postUrl = `${baseUrl}/blog/${post.slug}`

  const title = `${post.title} | ${SITE_NAME} Blog`

  // Keywords from tags and category
  const keywords = [
    'YouTube',
    'comment analysis',
    post.category,
    ...(post.tags || []),
  ]

  return {
    title,
    description: post.excerpt,
    keywords,
    authors: post.author ? [{ name: post.author.name }] : [{ name: `${SITE_NAME} Team` }],
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      url: postUrl,
      siteName: SITE_NAME,
      images: [
        {
          url: post.featuredImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt || post.publishedAt,
      authors: post.author ? [post.author.name] : [`${SITE_NAME} Team`],
      section: post.category,
      tags: post.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: [post.featuredImage],
    },
    alternates: {
      canonical: postUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

/**
 * Generates JSON-LD structured data for different page types
 * @param type - The type of structured data to generate
 * @param data - The data to use for generation
 * @returns JSON-LD structured data object
 */
export function generateStructuredData(
  type: 'video',
  data: Video
): object
export function generateStructuredData(
  type: 'article',
  data: BlogPost
): object
export function generateStructuredData(
  type: 'website',
  data?: { name?: string; description?: string }
): object
export function generateStructuredData(
  type: 'organization',
  data?: OrganizationData
): object
export function generateStructuredData(
  type: 'breadcrumb',
  data: BreadcrumbItem[]
): object
export function generateStructuredData(
  type: StructuredDataType,
  data?: Video | BlogPost | BreadcrumbItem[] | OrganizationData | { name?: string; description?: string }
): object {
  const baseUrl = getBaseUrl()

  switch (type) {
    case 'video':
      return generateVideoStructuredData(data as Video, baseUrl)

    case 'article':
      return generateArticleStructuredData(data as BlogPost, baseUrl)

    case 'website':
      return generateWebsiteStructuredData(data as { name?: string; description?: string } | undefined, baseUrl)

    case 'organization':
      return generateOrganizationStructuredData(data as OrganizationData | undefined, baseUrl)

    case 'breadcrumb':
      return generateBreadcrumbStructuredData(data as BreadcrumbItem[])

    default:
      return {}
  }
}

/**
 * Generate VideoObject structured data
 */
function generateVideoStructuredData(video: Video, baseUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.description || `Video by ${video.channelTitle}`,
    thumbnailUrl: video.thumbnailUrlHigh || video.thumbnailUrl,
    uploadDate: video.publishedAt,
    duration: undefined, // Duration not available in current data model
    contentUrl: `https://www.youtube.com/watch?v=${video.id}`,
    embedUrl: `https://www.youtube.com/embed/${video.id}`,
    interactionStatistic: [
      {
        '@type': 'InteractionCounter',
        interactionType: 'https://schema.org/WatchAction',
        userInteractionCount: video.stats.viewCount,
      },
      {
        '@type': 'InteractionCounter',
        interactionType: 'https://schema.org/LikeAction',
        userInteractionCount: video.stats.likeCount,
      },
      {
        '@type': 'InteractionCounter',
        interactionType: 'https://schema.org/CommentAction',
        userInteractionCount: video.stats.commentCount,
      },
    ],
    author: {
      '@type': 'Person',
      name: video.channelTitle,
      url: `https://www.youtube.com/channel/${video.channelId}`,
    },
    // Custom extension for emotion analysis
    mainEntity: {
      '@type': 'Dataset',
      name: `Comment Emotion Analysis for ${video.title}`,
      description: `AI-powered emotion analysis of ${video.stats.commentCount} comments`,
      url: `${baseUrl}/video/${video.id}`,
      creator: {
        '@type': 'Organization',
        name: SITE_NAME,
      },
    },
  }
}

/**
 * Generate Article structured data
 */
function generateArticleStructuredData(post: BlogPost, baseUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    image: post.featuredImage,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: {
      '@type': 'Person',
      name: post.author?.name || `${SITE_NAME} Team`,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/logo.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${baseUrl}/blog/${post.slug}`,
    },
    articleSection: post.category,
    wordCount: post.content.split(/\s+/).length,
    keywords: post.tags?.join(', '),
    timeRequired: `PT${post.readTime}M`,
  }
}

/**
 * Generate Website structured data
 */
function generateWebsiteStructuredData(
  data: { name?: string; description?: string } | undefined,
  baseUrl: string
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: data?.name || SITE_NAME,
    description: data?.description || DEFAULT_DESCRIPTION,
    url: baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/video/{video_id}`,
      },
      'query-input': 'required name=video_id',
    },
  }
}

/**
 * Generate Organization structured data
 */
function generateOrganizationStructuredData(
  data: OrganizationData | undefined,
  baseUrl: string
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: data?.name || SITE_NAME,
    url: data?.url || baseUrl,
    logo: data?.logo || `${baseUrl}/logo.png`,
    sameAs: data?.sameAs || [],
    description: DEFAULT_DESCRIPTION,
  }
}

/**
 * Generate BreadcrumbList structured data
 */
function generateBreadcrumbStructuredData(items: BreadcrumbItem[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

/**
 * Helper to create a script tag for structured data
 * @param structuredData - The structured data object
 * @returns Props for a script tag with JSON-LD
 */
export function getStructuredDataScriptProps(structuredData: object): {
  type: string
  dangerouslySetInnerHTML: { __html: string }
} {
  return {
    type: 'application/ld+json',
    dangerouslySetInnerHTML: { __html: JSON.stringify(structuredData) },
  }
}

/**
 * Generates default metadata for pages without specific data
 * @param options - Optional overrides for title, description, and path
 * @returns Next.js Metadata object
 */
export function generateDefaultMetadata(options?: {
  title?: string
  description?: string
  path?: string
  image?: string
}): Metadata {
  const baseUrl = getBaseUrl()
  const title = options?.title ? `${options.title} | ${SITE_NAME}` : `${SITE_NAME} - YouTube Comment Emotion Analyzer`
  const description = options?.description || DEFAULT_DESCRIPTION
  const url = options?.path ? getCanonicalUrl(options.path) : baseUrl
  const image = options?.image || `${baseUrl}/og-image.png`

  return {
    title,
    description,
    keywords: ['YouTube', 'comments', 'analysis', 'sentiment', 'emotion', 'drama', 'trending', 'AI'],
    openGraph: {
      title,
      description,
      type: 'website',
      url,
      siteName: SITE_NAME,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: SITE_NAME,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
    alternates: {
      canonical: url,
    },
    robots: {
      index: true,
      follow: true,
    },
    metadataBase: new URL(baseUrl),
  }
}
