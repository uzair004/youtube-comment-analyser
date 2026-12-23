import { Metadata } from 'next';
import BlogIndexClient from './BlogIndexClient';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Discover the latest drama, funniest moments, and trending insights from YouTube comments. Our AI-powered analysis reveals what viewers really think.',
  openGraph: {
    title: 'Crowdtone Blog',
    description:
      'Discover the latest drama, funniest moments, and trending insights from YouTube comments.',
    type: 'website',
  },
};

// Blog post type definition
export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  category: 'drama' | 'funny' | 'insights' | 'trends';
  publishedAt: string;
  readTime: number;
  views?: number;
}

// Fetch blog posts from API
async function getBlogPosts(): Promise<BlogPost[]> {
  try {
    const baseUrl = process.env.BACKEND_URL || 'http://localhost:3456/api';
    const res = await fetch(`${baseUrl}/blog/posts`, {
      next: { revalidate: 60 }, // Revalidate every 60 seconds
    });

    if (!res.ok) {
      throw new Error('Failed to fetch blog posts');
    }

    return (await res.json()).data.posts;
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    // Return empty array if API is not available
    return [];
  }
}

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return <BlogIndexClient initialPosts={posts} />;
}
