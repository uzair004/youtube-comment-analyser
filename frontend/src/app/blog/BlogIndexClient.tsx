'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import BlogCard, { BlogCardSkeleton, BlogCategory } from '@/components/blog/BlogCard';
import type { BlogPost } from './page';

interface BlogIndexClientProps {
  initialPosts: BlogPost[];
}

// Category filter options
const categories: { value: BlogCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'All Posts' },
  { value: 'drama', label: 'Drama' },
  { value: 'funny', label: 'Funny' },
  { value: 'insights', label: 'Insights' },
  { value: 'trends', label: 'Trends' },
];

// Category filter button component
function CategoryFilter({
  categories,
  activeCategory,
  onCategoryChange,
}: {
  categories: { value: BlogCategory | 'all'; label: string }[];
  activeCategory: BlogCategory | 'all';
  onCategoryChange: (category: BlogCategory | 'all') => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((cat) => (
        <button
          key={cat.value}
          onClick={() => onCategoryChange(cat.value)}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
            activeCategory === cat.value
              ? 'bg-purple-600 text-white shadow-md'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {cat.label}
        </button>
      ))}
    </div>
  );
}

// Most Read sidebar component
function MostReadSidebar({ posts }: { posts: BlogPost[] }) {
  // Sort by views and take top 5
  const mostRead = useMemo(() => {
    return [...posts]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 5);
  }, [posts]);

  if (mostRead.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-50 rounded-xl p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
        Most Read
      </h2>
      <div className="space-y-4">
        {mostRead.map((post, index) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className="group flex gap-3 items-start"
          >
            <span className="flex-shrink-0 w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-sm font-bold">
              {index + 1}
            </span>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-medium text-gray-900 line-clamp-2 group-hover:text-purple-600 transition-colors">
                {post.title}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {post.views ? `${post.views.toLocaleString()} views` : 'New'}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

// Empty state component
function EmptyState({ category }: { category: BlogCategory | 'all' }) {
  return (
    <div className="text-center py-16">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        No posts yet
      </h3>
      <p className="text-gray-600 max-w-md mx-auto">
        {category === 'all'
          ? 'Check back soon for the latest insights from YouTube comments.'
          : `No ${category} posts available yet. Check back soon!`}
      </p>
    </div>
  );
}

export default function BlogIndexClient({ initialPosts }: BlogIndexClientProps) {
  const [activeCategory, setActiveCategory] = useState<BlogCategory | 'all'>('all');

  // Filter posts by category
  const filteredPosts = useMemo(() => {
    if (activeCategory === 'all') {
      return initialPosts;
    }
    return initialPosts.filter((post) => post.category === activeCategory);
  }, [initialPosts, activeCategory]);

  return (
    <div className="bg-gradient-to-b from-gray-50 to-white min-h-screen">
      {/* Hero Section */}
      <section className="py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              <span className="bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                CommentPulse
              </span>{' '}
              Blog
            </h1>
            <p className="text-lg text-gray-600">
              Discover the latest drama, funniest moments, and trending insights from YouTube comments.
              Our AI-powered analysis reveals what viewers really think.
            </p>
          </div>

          {/* Category Filters */}
          <div className="mt-8 flex justify-center">
            <CategoryFilter
              categories={categories}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
            />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Blog Posts Grid */}
            <div className="flex-1">
              {filteredPosts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredPosts.map((post) => (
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
              ) : (
                <EmptyState category={activeCategory} />
              )}
            </div>

            {/* Sidebar - Most Read */}
            {initialPosts.length > 0 && (
              <aside className="lg:w-80 flex-shrink-0">
                <div className="sticky top-24">
                  <MostReadSidebar posts={initialPosts} />

                  {/* Newsletter Signup */}
                  <div className="mt-6 bg-gradient-to-br from-purple-600 to-pink-500 rounded-xl p-6 text-white">
                    <h3 className="font-bold text-lg mb-2">Stay Updated</h3>
                    <p className="text-sm text-purple-100 mb-4">
                      Get the latest drama and insights delivered to your inbox.
                    </p>
                    <form className="space-y-3">
                      <input
                        type="email"
                        placeholder="Enter your email"
                        className="w-full px-4 py-2 rounded-lg bg-white/20 border border-white/30 text-white placeholder-purple-200 focus:outline-none focus:ring-2 focus:ring-white/50"
                      />
                      <button
                        type="submit"
                        className="w-full px-4 py-2 bg-white text-purple-600 rounded-lg font-medium hover:bg-purple-50 transition-colors"
                      >
                        Subscribe
                      </button>
                    </form>
                  </div>
                </div>
              </aside>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

// Export loading skeleton for Suspense
export function BlogIndexSkeleton() {
  return (
    <div className="bg-gradient-to-b from-gray-50 to-white min-h-screen">
      <section className="py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div className="h-12 bg-gray-200 rounded-lg animate-pulse w-3/4 mx-auto mb-4" />
            <div className="h-6 bg-gray-200 rounded animate-pulse w-full" />
          </div>
          <div className="mt-8 flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-10 w-24 bg-gray-200 rounded-full animate-pulse" />
            ))}
          </div>
        </div>
      </section>

      <section className="pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-8">
            <div className="flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <BlogCardSkeleton key={i} />
                ))}
              </div>
            </div>
            <aside className="lg:w-80 flex-shrink-0">
              <div className="bg-gray-100 rounded-xl p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-1/2 mb-4" />
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex gap-3">
                      <div className="w-6 h-6 bg-gray-200 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-full" />
                        <div className="h-3 bg-gray-200 rounded w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
