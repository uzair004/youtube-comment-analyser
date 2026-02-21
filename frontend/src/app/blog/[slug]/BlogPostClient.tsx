'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import BlogCard, { BlogCategory } from '@/components/blog/BlogCard';
import type { BlogPost, RelatedPost } from './page';

interface BlogPostClientProps {
  post: BlogPost;
  relatedPosts: RelatedPost[];
}

// Category colors and labels
const categoryConfig: Record<BlogCategory, { label: string; color: string; bgColor: string }> = {
  drama: { label: 'Drama', color: '#F44336', bgColor: '#F4433620' },
  funny: { label: 'Funny', color: '#FFEB3B', bgColor: '#FFEB3B30' },
  insights: { label: 'Insights', color: '#8B5CF6', bgColor: '#8B5CF620' },
  trends: { label: 'Trends', color: '#00BCD4', bgColor: '#00BCD420' },
};

// Format date for display
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

// Category badge component
function CategoryBadge({ category }: { category: BlogCategory }) {
  const config = categoryConfig[category];

  return (
    <span
      className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border"
      style={{
        backgroundColor: config.bgColor,
        color: config.color,
        borderColor: `${config.color}40`,
      }}
    >
      {config.label}
    </span>
  );
}

// Share buttons component
function ShareButtons({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState(url);

  useEffect(() => {
    // Update URL on client side
    setShareUrl(window.location.href);
  }, []);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleTwitterShare = () => {
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      title
    )}&url=${encodeURIComponent(shareUrl)}`;
    window.open(twitterUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground">Share:</span>

      {/* Twitter/X Share Button */}
      <button
        onClick={handleTwitterShare}
        className="p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors group"
        aria-label="Share on Twitter"
      >
        <svg
          className="w-5 h-5 text-muted-foreground group-hover:text-foreground"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </button>

      {/* Copy Link Button */}
      <button
        onClick={handleCopyLink}
        className={`p-2 rounded-full transition-colors ${
          copied
            ? 'bg-green-900/30 text-green-400'
            : 'bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground'
        }`}
        aria-label="Copy link"
      >
        {copied ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"
            />
          </svg>
        )}
      </button>
    </div>
  );
}

// Simple markdown to HTML converter (basic implementation)
function renderMarkdown(content: string): string {
  let html = content;

  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold text-foreground mt-8 mb-4">$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold text-foreground mt-10 mb-4">$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold text-foreground mt-10 mb-4">$1</h1>');

  // Bold and italic
  html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong class="font-bold"><em>$1</em></strong>');
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold">$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');

  // Links
  html = html.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2" class="text-purple-400 hover:text-purple-300 underline" target="_blank" rel="noopener noreferrer">$1</a>'
  );

  // Code blocks
  html = html.replace(
    /```([\s\S]*?)```/g,
    '<pre class="bg-muted rounded-lg p-4 overflow-x-auto my-4"><code class="text-sm text-foreground">$1</code></pre>'
  );

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code class="bg-muted px-1.5 py-0.5 rounded text-sm text-purple-400">$1</code>');

  // Blockquotes
  html = html.replace(
    /^> (.*$)/gim,
    '<blockquote class="border-l-4 border-purple-500 pl-4 my-4 italic text-muted-foreground">$1</blockquote>'
  );

  // Unordered lists
  html = html.replace(/^\* (.*$)/gim, '<li class="ml-4 list-disc">$1</li>');
  html = html.replace(/^- (.*$)/gim, '<li class="ml-4 list-disc">$1</li>');

  // Ordered lists
  html = html.replace(/^\d+\. (.*$)/gim, '<li class="ml-4 list-decimal">$1</li>');

  // Wrap consecutive list items
  html = html.replace(
    /(<li class="ml-4 list-disc">.*<\/li>\n?)+/g,
    '<ul class="my-4 space-y-2">$&</ul>'
  );
  html = html.replace(
    /(<li class="ml-4 list-decimal">.*<\/li>\n?)+/g,
    '<ol class="my-4 space-y-2">$&</ol>'
  );

  // Paragraphs (wrap remaining text in <p> tags)
  html = html
    .split('\n\n')
    .map((para) => {
      const trimmed = para.trim();
      if (
        trimmed &&
        !trimmed.startsWith('<h') &&
        !trimmed.startsWith('<ul') &&
        !trimmed.startsWith('<ol') &&
        !trimmed.startsWith('<blockquote') &&
        !trimmed.startsWith('<pre')
      ) {
        return `<p class="text-muted-foreground leading-relaxed my-4">${trimmed}</p>`;
      }
      return trimmed;
    })
    .join('\n');

  // Clean up extra line breaks
  html = html.replace(/\n/g, '');

  return html;
}

// Related Posts section component
function RelatedPosts({ posts }: { posts: RelatedPost[] }) {
  if (posts.length === 0) {
    return null;
  }

  return (
    <section className="mt-16 pt-12 border-t border-border">
      <h2 className="text-2xl font-bold text-foreground mb-8">Related Posts</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post) => (
          <BlogCard
            key={post.id}
            title={post.title}
            slug={post.slug}
            excerpt={post.excerpt}
            featuredImage={post.featuredImage}
            category={post.category}
            publishedAt={post.publishedAt}
            readTime={post.readTime}
          />
        ))}
      </div>
    </section>
  );
}

export default function BlogPostClient({ post, relatedPosts }: BlogPostClientProps) {
  const siteUrl = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <article className="bg-background">
      {/* Hero Section */}
      <div className="relative bg-gray-900">
        {/* Featured Image */}
        <div className="relative h-[300px] sm:h-[400px] md:h-[500px] w-full">
          <Image
            src={post.featuredImage}
            alt={post.title}
            fill
            className="object-cover opacity-70"
            priority
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/50 to-transparent" />
        </div>

        {/* Title Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12">
          <div className="mx-auto max-w-4xl">
            <CategoryBadge category={post.category} />
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mt-4 leading-tight">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 mt-6 text-gray-300">
              {post.author && (
                <div className="flex items-center gap-2">
                  {post.author.avatar ? (
                    <Image
                      src={post.author.avatar}
                      alt={post.author.name}
                      width={32}
                      height={32}
                      className="rounded-full"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white font-medium">
                      {post.author.name.charAt(0)}
                    </div>
                  )}
                  <span className="font-medium">{post.author.name}</span>
                </div>
              )}
              <span className="text-gray-400">-</span>
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              <span className="text-gray-400">-</span>
              <span>{post.readTime} min read</span>
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
        {/* Share Buttons */}
        <div className="flex justify-between items-center mb-8 pb-8 border-b border-border">
          <ShareButtons title={post.title} url={`${siteUrl}/blog/${post.slug}`} />
          {post.views && (
            <span className="text-sm text-muted-foreground">
              {post.views.toLocaleString()} views
            </span>
          )}
        </div>

        {/* Article Content */}
        <div
          className="prose prose-lg prose-invert max-w-none"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }}
        />

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="mt-12 pt-8 border-t border-border">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Tags
            </h3>
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 bg-muted text-muted-foreground rounded-full text-sm hover:bg-muted/80 transition-colors"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Share Buttons */}
        <div className="mt-12 pt-8 border-t border-border">
          <p className="text-muted-foreground mb-4">Enjoyed this article? Share it with others!</p>
          <ShareButtons title={post.title} url={`${siteUrl}/blog/${post.slug}`} />
        </div>

        {/* Related Posts */}
        <RelatedPosts posts={relatedPosts} />

        {/* Back to Blog Link */}
        <div className="mt-12 pt-8 border-t border-border">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-purple-400 hover:text-purple-300 font-medium transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Back to Blog
          </Link>
        </div>
      </div>
    </article>
  );
}
