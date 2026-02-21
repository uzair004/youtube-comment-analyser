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

// Home page video card type (distinct from LeaderboardEntry)
export interface LeaderboardVideo {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  channelName: string;
  dominantEmotion: string;
  emotionScore: number;
  viewCount?: number;
  commentCount?: number;
}

// Home page leaderboard state
export interface HomeLeaderboardData {
  trending: LeaderboardVideo[];
  favorites: LeaderboardVideo[];
  stats: {
    totalVideos: number;
    totalComments: number;
    dominantEmotionThisWeek: string;
  };
}

// Premium transcript insights types

export interface KeyPoint {
  text: string
  timestamp: number
}

export interface ToneSegment {
  start: number
  end: number
  tone: string
}

export interface TopicSegment {
  start: number
  end: number
  topic: string
}

export interface TranscriptInsightsData {
  // Full data (premium)
  keyPoints?: KeyPoint[]
  creatorCTAs?: string[]
  viewerTakeaways?: string[]
  references?: string[]
  overallTone?: string
  toneSegments?: ToneSegment[]
  topicSegments?: TopicSegment[]
  analyzedAt?: string

  // Teaser data (free)
  keyPointCount?: number
  creatorCTACount?: number
  referenceCount?: number
  toneSegmentCount?: number
  topicSegmentCount?: number
  hasInsights?: boolean

  // Access level
  premium: boolean
  teaser?: boolean
}

// API Configuration
// Both SSR and client-side use absolute URLs to the backend
// NEXT_PUBLIC_API_URL is set at build time for client-side
// BACKEND_URL is set at runtime for server-side (Docker)
function getApiBaseUrl(): string {
  // Server-side: use BACKEND_URL (for Docker: http://app:3456/api)
  if (typeof window === 'undefined') {
    return process.env.BACKEND_URL || 'http://localhost:3456/api';
  }
  // Client-side: use NEXT_PUBLIC_API_URL (for browser: http://localhost:3456/api)
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3456/api';
}

// Helper function for API requests
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${getApiBaseUrl()}${endpoint}`;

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
 * API response wrapper type
 */
interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

/**
 * Video API response data type
 */
interface VideoApiData {
  video: {
    id: number;
    youtubeId: string;
    title: string;
    description: string;
    thumbnailUrl: string;
    duration: number;
    viewCount: number;
    likeCount: number | null;
    totalComments: number;
    category: string;
    tags: string[];
    channelId: string;
    channelName: string;
    channelUrl: string;
    uploadDate: string | null;
    hasTranscript: boolean;
    analyzedAt: string;
    dominantEmotion: EmotionKey;
    emotionScores: Record<string, number>;
  };
  totalAnalyzed: number;
  commentsByEmotion: Record<string, Array<{
    id: number;
    text: string;
    authorName: string;
    likeCount: number;
    emotion: string;
    certainty: number;
    isPinned: boolean;
    authorIsChannelOwner: boolean;
  }>>;
}

/**
 * Fetch video data by ID
 * @param id - The YouTube video ID
 * @returns Promise resolving to Video data
 */
export async function fetchVideo(id: string): Promise<Video> {
  const response = await apiRequest<ApiResponse<VideoApiData>>(`/videos/${id}`);

  if (!response.success || !response.data) {
    throw new Error(response.error || 'Failed to fetch video');
  }

  const { video, commentsByEmotion } = response.data;

  // Flatten comments from grouped structure
  const comments: Comment[] = [];
  const highlightComments: Record<string, Comment> = {};

  Object.entries(commentsByEmotion).forEach(([emotion, emotionComments]) => {
    emotionComments.forEach((c) => {
      // Use the grouped emotion key as fallback if comment emotion is null
      const commentEmotion = (c.emotion || emotion || 'UNKNOWN') as EmotionKey;
      const comment: Comment = {
        id: String(c.id),
        author: c.authorName,
        text: c.text,
        likeCount: c.likeCount,
        publishedAt: '', // Not provided by API
        emotion: commentEmotion,
        certainty: c.certainty,
      };
      comments.push(comment);

      // Track highest-liked comment per emotion as highlight
      if (!highlightComments[emotion] || c.likeCount > highlightComments[emotion].likeCount) {
        highlightComments[emotion] = comment;
      }
    });
  });

  // Calculate emotion breakdown
  const emotionBreakdown: EmotionScore[] = Object.entries(video.emotionScores).map(
    ([emotion, percentage]) => ({
      emotion: emotion as EmotionKey,
      count: Math.round(percentage * response.data.totalAnalyzed),
      percentage: percentage * 100,
    })
  );

  return {
    id: video.youtubeId,
    title: video.title,
    description: video.description,
    channelTitle: video.channelName,
    channelId: video.channelId,
    publishedAt: video.uploadDate || video.analyzedAt,
    thumbnailUrl: video.thumbnailUrl,
    thumbnailUrlHigh: video.thumbnailUrl.replace(/\/(default|mqdefault|hqdefault|sddefault)\./, '/hqdefault.'),
    stats: {
      viewCount: video.viewCount,
      likeCount: video.likeCount || 0,
      commentCount: video.totalComments,
    },
    emotionScores: Object.fromEntries(
      Object.entries(video.emotionScores).map(([k, v]) => [k, Math.round(v * response.data.totalAnalyzed)])
    ),
    emotionBreakdown,
    dominantEmotion: video.dominantEmotion,
    comments,
    highlightComments,
    hasTranscript: video.hasTranscript,
    analyzedAt: video.analyzedAt,
  };
}

/**
 * Fetch leaderboard data
 * @returns Promise resolving to LeaderboardData
 */
export async function fetchLeaderboard(): Promise<LeaderboardData> {
  return apiRequest<LeaderboardData>('/leaderboard');
}

/**
 * Fetch recently analyzed videos
 * @param limit - Number of videos to fetch (default 6)
 * @returns Promise resolving to LeaderboardVideo array
 */
interface RecentVideoResponse {
  success: boolean;
  data: {
    videos: Array<{
      youtubeId: string;
      title: string;
      thumbnailUrl: string;
      channelName: string;
      dominantEmotion: string;
      emotionScores: Record<string, number>;
      viewCount: number;
      totalComments: number;
      analyzedAt: string;
      _count?: { comments: number };
    }>;
  };
}

export async function fetchRecentVideos(limit = 6): Promise<LeaderboardVideo[]> {
  const response = await apiRequest<RecentVideoResponse>(
    `/leaderboard/recent?limit=${limit}`
  );
  return (response.data?.videos || []).map((v) => ({
    videoId: v.youtubeId,
    title: v.title,
    thumbnailUrl: v.thumbnailUrl,
    channelName: v.channelName,
    dominantEmotion: v.dominantEmotion,
    emotionScore: v.emotionScores?.[v.dominantEmotion] || 0,
    viewCount: v.viewCount,
    commentCount: v.totalComments || v._count?.comments || 0,
  }));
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

/**
 * Fetch transcript insights for a video
 * Returns full data for premium users, teaser for free users
 * @param videoId - The YouTube video ID
 * @param accessToken - Optional access token for server-side cookie forwarding
 * @returns Promise resolving to TranscriptInsightsData or null
 */
export async function fetchTranscriptInsights(
  videoId: string,
  accessToken?: string
): Promise<TranscriptInsightsData | null> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`
  }

  const apiUrl = getApiBaseUrl()
  const res = await fetch(`${apiUrl}/videos/${videoId}/transcript-insights`, {
    headers,
    next: { revalidate: 60 },
  })

  if (!res.ok) return null

  const json = await res.json()
  if (!json.success || !json.data) return null

  return {
    ...json.data,
    premium: json.premium ?? false,
    teaser: json.teaser ?? false,
  }
}
