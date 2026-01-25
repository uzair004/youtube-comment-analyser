'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Card } from '@/components/ui';

export type BlogCategory = 'drama' | 'funny' | 'insights' | 'trends';

export interface BlogCardProps {
  title: string;
  slug: string;
  excerpt: string;
  featuredImage: string;
  category: BlogCategory;
  publishedAt: string;
  readTime?: number;
  className?: string;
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
    month: 'short',
    day: 'numeric',
  });
}

// Category badge component
function CategoryBadge({ category }: { category: BlogCategory }) {
  const config = categoryConfig[category];

  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border"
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

const BlogCard: React.FC<BlogCardProps> = ({
  title,
  slug,
  excerpt,
  featuredImage,
  category,
  publishedAt,
  readTime,
  className = '',
}) => {
  return (
    <Link href={`/blog/${slug}`} className={`block ${className}`}>
      <Card
        hover
        className="group overflow-hidden h-full flex flex-col"
      >
        {/* Featured Image */}
        <div className="relative aspect-[16/9] bg-gray-100 overflow-hidden">
          <Image
            src={featuredImage}
            alt={title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            loading="lazy"
          />
          {/* Category badge overlay */}
          <div className="absolute top-3 left-3">
            <CategoryBadge category={category} />
          </div>
          {/* Gradient overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col flex-1">
          <h3 className="font-semibold text-gray-900 text-lg line-clamp-2 group-hover:text-purple-600 transition-colors">
            {title}
          </h3>

          <p className="text-gray-600 text-sm mt-2 line-clamp-3 flex-1">
            {excerpt}
          </p>

          {/* Meta info */}
          <div className="flex items-center gap-3 mt-4 text-xs text-gray-400">
            <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
            {readTime && (
              <>
                <span>-</span>
                <span>{readTime} min read</span>
              </>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
};

export default BlogCard;

// Export skeleton component for loading states
export function BlogCardSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <div className="aspect-[16/9] w-full bg-gray-200 animate-pulse" />
      <div className="p-5 space-y-3">
        <div className="h-5 bg-gray-200 rounded animate-pulse w-3/4" />
        <div className="h-5 bg-gray-200 rounded animate-pulse w-full" />
        <div className="h-4 bg-gray-200 rounded animate-pulse w-full" />
        <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3" />
        <div className="h-3 bg-gray-200 rounded animate-pulse w-1/3 mt-4" />
      </div>
    </div>
  );
}
