/**
 * API client helper functions for YouTube Comment Analyzer
 */

import { EmotionKey } from './emotions';

// Types

export interface VideoStats {
  viewCount: number;
  likeCount: number;
  commentCount: number;
}

export interface Comment {
  id: string;
  author: string;
  authorProfileImageUrl?: string;
  text: string;
  likeCount: number;
  publishedAt: string;
  emotion: EmotionKey;
  certainty: number;
}

export interface EmotionScore {
  emotion: EmotionKey;
  count: number;
  percentage: number;
}

export interface Video {
  id: string;
  title: string;
  description: string;
  channelTitle: string;
  channelId: string;
  publishedAt: string;
  thumbnailUrl: string;
  thumbnailUrlHigh: string;
  stats: VideoStats;
  emotionScores: Record<string, number>;
  emotionBreakdown: EmotionScore[];
  dominantEmotion: EmotionKey;
  comments: Comment[];
  highlightComments: Record<string, Comment>;
  hasTranscript: boolean;
  analyzedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  score: number;
  dominantEmotion: EmotionKey;
  commentCount: number;
}

export interface LeaderboardCategory {
  emotion: EmotionKey;
  label: string;
  videos: LeaderboardEntry[];
}

export interface LeaderboardData {
  categories: LeaderboardCategory[];
  lastUpdated: string;
}

export interface AnalysisResult {
  videoId: string;
  status: 'processing' | 'completed' | 'error';
  video?: Video;
  error?: string;
}

export interface ApiError {
  message: string;
  code: string;
  status: number;
}

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

// Helper function for API requests
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const error: ApiError = {
      message: errorData.message || 'An error occurred',
      code: errorData.code || 'UNKNOWN_ERROR',
      status: response.status,
    };
    throw error;
  }

  return response.json();
}

/**
 * Fetch video data by ID
 * @param id - The YouTube video ID
 * @returns Promise resolving to Video data
 */
export async function fetchVideo(id: string): Promise<Video> {
  return apiRequest<Video>(`/videos/${id}`);
}

/**
 * Fetch leaderboard data
 * @returns Promise resolving to LeaderboardData
 */
export async function fetchLeaderboard(): Promise<LeaderboardData> {
  return apiRequest<LeaderboardData>('/leaderboard');
}

/**
 * Analyze a YouTube video by URL
 * @param url - The YouTube video URL
 * @returns Promise resolving to AnalysisResult
 */
export async function analyzeVideo(url: string): Promise<AnalysisResult> {
  return apiRequest<AnalysisResult>('/analyze', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
}

/**
 * Subscribe to newsletter
 * @param email - Email address to subscribe
 */
export async function subscribeNewsletter(email: string): Promise<void> {
  await apiRequest<{ success: boolean }>('/newsletter/subscribe', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

/**
 * Check analysis status
 * @param videoId - The video ID to check
 * @returns Promise resolving to AnalysisResult with current status
 */
export async function checkAnalysisStatus(videoId: string): Promise<AnalysisResult> {
  return apiRequest<AnalysisResult>(`/analyze/status/${videoId}`);
}

/**
 * Fetch related videos
 * @param videoId - The video ID to get related videos for
 * @returns Promise resolving to array of related video entries
 */
export async function fetchRelatedVideos(videoId: string): Promise<LeaderboardEntry[]> {
  return apiRequest<LeaderboardEntry[]>(`/videos/${videoId}/related`);
}

/**
 * Extract video ID from YouTube URL
 * @param url - YouTube video URL
 * @returns Video ID or null if invalid
 */
export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

/**
 * Format view count for display
 * @param count - Number to format
 * @returns Formatted string (e.g., "1.2M")
 */
export function formatCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1)}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1)}K`;
  }
  return count.toString();
}

/**
 * Format date for display
 * @param dateString - ISO date string
 * @returns Formatted date string
 */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
