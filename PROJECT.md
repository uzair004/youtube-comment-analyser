# YouTube Comment Analyzer - Project Context

## Quick Summary

A web application that analyzes YouTube video comments using AI (Google Gemini) to detect emotions and sentiment. Features include emotion leaderboards, video comparison, transcript insights, and auto-generated blog content.

**Target Users**: YouTube creators (10K-500K subscribers) + curious browsers searching for trending/controversial content

**Tech Stack**: Node.js/Express backend, Next.js 15 frontend, PostgreSQL database, Prisma ORM, Tailwind CSS, Google Gemini AI

---

## Project Structure

```
youtube-comment-analyser/
├── api/                    # Express backend
│   ├── server.js           # Main server entry (port 3456 default)
│   └── routes/
│       ├── analyze.js      # POST /api/analyze - trigger video analysis
│       ├── videos.js       # GET /api/videos, /api/videos/:id
│       ├── leaderboard.js  # GET /api/leaderboard - emotion rankings
│       ├── blog.js         # GET/POST /api/blog/posts
│       ├── newsletter.js   # POST /api/newsletter/subscribe
│       └── transcriptInsights.js  # Transcript analysis endpoints
├── frontend/               # Next.js 15 (App Router)
│   ├── src/app/
│   │   ├── page.tsx        # Landing page with hero, trending, email capture
│   │   ├── explore/        # Emotion leaderboards
│   │   ├── video/[id]/     # Video analysis page
│   │   ├── compare/        # Side-by-side video comparison
│   │   ├── blog/           # Auto-generated blog posts
│   │   ├── sitemap.ts      # Dynamic sitemap
│   │   └── robots.ts       # SEO robots.txt
│   ├── src/components/
│   │   ├── ui/             # Button, Card, Input, Badge, Skeleton
│   │   ├── layout/         # Header, Footer, EmailCapture, Container
│   │   ├── emotion/        # EmotionChart, EmotionBadge
│   │   └── video/          # VideoCard, VideoPageClient
│   ├── src/lib/
│   │   ├── api.ts          # API client with SSR support
│   │   ├── emotions.ts     # Emotion constants (colors, emojis, labels)
│   │   └── seo.ts          # SEO metadata helpers
│   └── next.config.js      # API proxy to backend (port 3456)
├── services/               # Core business logic
│   ├── youtubeService.js   # YouTube Data API integration
│   ├── geminiService.js    # Google Gemini AI for emotion analysis
│   └── transcriptService.js
├── prisma/
│   └── schema.prisma       # Database schema
├── db/                     # Database access layer
│   └── index.js            # Prisma client + helper functions
├── docker-compose.yml      # PostgreSQL + app containers
└── package.json            # Root package (backend)
```

---

## Database Schema (PostgreSQL via Prisma)

### Core Models

**Video** - Analyzed YouTube videos
- `youtubeId` (unique), `title`, `description`, `thumbnailUrl`
- `viewCount`, `likeCount`, `totalComments`, `channelName`
- `dominantEmotion`, `emotionScores` (JSON aggregated scores)
- Relations: `comments[]`, `transcript`, `transcriptInsights`

**Comment** - Individual comments with emotion analysis
- `youtubeCommentId`, `text`, `authorName`, `likeCount`
- `emotion` (analyzed emotion), `certainty` (confidence score)
- Belongs to `Video`

**Transcript** - Video transcripts with timestamps
- `content` (full text), `segments` (JSON with timestamps)
- One-to-one with `Video`

**TranscriptInsights** - AI-analyzed transcript insights
- `keyPoints`, `creatorCTAs`, `viewerTakeaways`
- `overallTone`, `toneSegments`, `topicSegments`

**BlogPost** - Auto-generated blog content
- `slug`, `title`, `content`, `excerpt`
- `type`: weekly_roundup, emotion_spotlight, creator_profile, trend_piece
- `featuredVideoIds[]`

**NewsletterSubscriber** - Email list
- `email` (unique), `source`, `isActive`

---

## API Endpoints

### Backend (Express - port 3456)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/analyze` | POST | Analyze a YouTube video URL |
| `/api/videos` | GET | List all analyzed videos |
| `/api/videos/:id` | GET | Get video by DB ID or YouTube ID |
| `/api/videos/:id/emotions` | GET | Emotion summary for video |
| `/api/leaderboard` | GET | Videos ranked by emotion categories |
| `/api/blog/posts` | GET | List blog posts (paginated) |
| `/api/blog/posts/:slug` | GET | Single blog post |
| `/api/newsletter/subscribe` | POST | Subscribe email |

### Frontend API Proxy

Next.js rewrites `/api/*` to backend at `http://localhost:3456/api/*`

**Important**: The `api.ts` client uses:
- Server-side: Absolute URL `http://localhost:3456/api`
- Client-side: Relative URL `/api` (goes through Next.js proxy)

---

## Emotion System

12 emotions analyzed via Gemini AI:

| Emotion | Color | Emoji | Use Case |
|---------|-------|-------|----------|
| JOY | #4CAF50 | 😊 | Happy/positive comments |
| LOVE | #E91E63 | ❤️ | Appreciation/admiration |
| FUNNY | #FFEB3B | 😂 | Humor/jokes |
| SURPRISE | #FF9800 | 😮 | Unexpected reactions |
| SADNESS | #2196F3 | 😢 | Sad/melancholic |
| ANGER | #F44336 | 😠 | Controversial/heated |
| FEAR | #9C27B0 | 😨 | Worried/anxious |
| EDUCATIONAL | #607D8B | 📚 | Informative discussions |
| INSPIRING | #00BCD4 | ✨ | Motivational |
| QUESTIONS | #3F51B5 | ❓ | Curiosity/queries |
| SUGGESTIONS | #009688 | 💡 | Recommendations |
| SPAM | #9E9E9E | 🚫 | Low-quality content |

**Leaderboard Categories** (displayed on Explore page):
FUNNY, LOVE, EDUCATIONAL, INSPIRING, ANGER, SURPRISE, JOY, QUESTIONS

---

## Frontend Pages

| Route | Description | Data Source |
|-------|-------------|-------------|
| `/` | Landing with hero, trending videos, stats, email capture | `/api/leaderboard` |
| `/explore` | Emotion category tabs with video cards | `/api/leaderboard?emotion=X` |
| `/explore/[emotion]` | Single emotion leaderboard | `/api/leaderboard?emotion=X` |
| `/video/[id]` | Video analysis with emotion chart, comments by emotion | `/api/videos/:id` |
| `/compare` | Side-by-side video comparison | Client-side |
| `/blog` | Blog post index | `/api/blog/posts` |
| `/blog/[slug]` | Individual blog post | `/api/blog/posts/:slug` |

---

## Key Implementation Details

### API Response Transformation

The leaderboard API returns:
```json
{ "categories": [...], "totalVideos": 9 }
```

Homepage transforms to:
```typescript
{
  trending: LeaderboardVideo[],    // from ANGER category
  favorites: LeaderboardVideo[],   // from LOVE category
  stats: { totalVideos, totalComments, dominantEmotionThisWeek }
}
```

### Video API Response

Backend returns wrapped response:
```json
{ "success": true, "data": { "video": {...}, "commentsByEmotion": {...} } }
```

Frontend `fetchVideo()` in `api.ts` transforms this to match `Video` interface.

### SSR Considerations

- `getApiBaseUrl()` in `api.ts` returns absolute URL for server, relative for client
- Video page is server-rendered for SEO
- Explore page is client-rendered with emotion tab caching

---

## Running the Project

### Prerequisites
- Node.js 18+
- Docker (for PostgreSQL)
- Google Gemini API key
- YouTube Data API key

### Environment Variables (.env)
```
DATABASE_URL=postgresql://user:pass@localhost:5433/youtube_comments
GEMINI_API_KEY=your_gemini_key
YOUTUBE_API_KEY=your_youtube_key
PORT=3456
```

### Commands
```bash
# Start database
docker compose up -d db

# Run migrations
npx prisma db push

# Start backend
npm run dev

# Start frontend (separate terminal)
cd frontend && npm run dev
```

**URLs**:
- Frontend: http://localhost:3001
- Backend: http://localhost:3456
- Prisma Studio: `npx prisma studio`

---

## Git Branch Strategy

Main feature branches:
- `feature/nextjs-frontend` - Next.js frontend foundation
- `feature/compare-tool` - Video comparison feature
- `feature/blog-newsletter` - Blog and newsletter system
- `feature/seo-optimization` - SEO features (sitemap, robots, metadata)
- `fix/frontend-api-issues` - API integration fixes

PRs target parent feature branches, then merge up to main.

---

## Known Issues / TODOs

1. **No authentication** - Creator dashboard planned but not implemented
2. **Blog auto-generation** - Schema exists but generation service not built
3. **Email sending** - Newsletter subscription saves to DB but no email service
4. **Transcript insights** - API exists but UI integration incomplete
5. **Video page transcript link** - Points to `/video/:id/transcript` which doesn't exist

---

## Design System

**Primary Color**: Purple (#8B5CF6)
**Secondary Color**: Coral/Orange (#F97316)
**Brand Vibe**: Playful & Smart (Spotify Wrapped meets Duolingo)

**Tailwind Theme** (in `globals.css`):
- Custom emotion colors via CSS variables
- Dark mode support via `prefers-color-scheme`
- Custom animations: fade-in, slide-up, pulse-soft

**UI Components** (`frontend/src/components/ui/`):
- Button (primary, secondary, outline, ghost variants)
- Card (with optional hover effect)
- Input (with error state)
- Badge (emotion-colored)
- Skeleton (loading states)

---

## Testing the Application

1. **Analyze a video**: Enter YouTube URL on homepage, redirects to `/video/:id`
2. **Explore emotions**: Click tabs on `/explore` to filter by emotion
3. **View video**: Click any video card to see full analysis
4. **Compare videos**: Go to `/compare`, enter two URLs
5. **Subscribe**: Enter email in footer or homepage capture

---

## File Quick Reference

| Need to... | Look at... |
|------------|------------|
| Add API endpoint | `api/routes/*.js` + register in `api/server.js` |
| Add frontend page | `frontend/src/app/[route]/page.tsx` |
| Change emotions | `frontend/src/lib/emotions.ts` |
| Update DB schema | `prisma/schema.prisma` then `npx prisma db push` |
| Modify API client | `frontend/src/lib/api.ts` |
| Change styling | `frontend/src/app/globals.css` or Tailwind classes |
| Add UI component | `frontend/src/components/ui/` |
