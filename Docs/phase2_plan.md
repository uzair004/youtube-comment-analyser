# YouTube Comment Analyser - Phase 2 Plan
## From MVP to Creator Insights Platform

---

## Executive Summary

Transform the working MVP into a **YouTube Creator Insights Platform** with:
- Enhanced video metadata (title, thumbnail, description, transcript)
- Hybrid emotion taxonomy (psychological + YouTube-specific)
- Video leaderboard by emotion categories
- Creator-focused analytics dashboard
- Freemium business model foundation

**Primary User**: YouTube Creators seeking audience sentiment insights
**Secondary User**: Viewers discovering videos by emotional content

---

## Market Analysis

### Competitive Landscape

| Tool | Price | Sentiment | Transcript | Gap |
|------|-------|-----------|------------|-----|
| Brand24 | $79/mo | Yes | No | Expensive, no transcript |
| Sprout Social | $199/mo | Yes | No | Enterprise pricing |
| OutlierKit | $9/mo | Basic | No | No deep emotion analysis |
| VidIQ/TubeBuddy | $7-49/mo | No | No | No sentiment at all |
| **Our Tool** | Free/Freemium | Deep | Yes | **Unique combination** |

### Our Differentiation
1. **Free tier** with meaningful features (vs $79+/mo competitors)
2. **Combined analysis**: Comments + Transcript + Emotions
3. **Public leaderboard**: Discovery angle competitors don't have
4. **Actionable insights**: Not just metrics, but recommendations

Sources: [Sprout Social](https://sproutsocial.com/insights/youtube-analytics-tools/), [Brand24](https://brand24.com/blog/youtube-analytics-tools/)

---

## Emotion Taxonomy (Hybrid Approach)

### Research-Based Decision

Based on [Ekman's model](https://en.wikipedia.org/wiki/Emotion_classification) (6 basic emotions) and [Plutchik's wheel](https://www.researchgate.net/figure/Ekmans-six-basic-emotions-and-Plutchiks-wheel-of-emotions-the-middle-circle-contains-8_fig1_346179935) (8 emotions), plus YouTube-specific needs:

### Proposed 12 Categories

| Category | Type | Description | Leaderboard Label |
|----------|------|-------------|-------------------|
| `JOY` | Core | Happiness, delight, amusement | "Most Joyful" |
| `LOVE` | Core | Admiration, appreciation, praise | "Most Loved" |
| `SURPRISE` | Core | Amazement, shock, unexpected | "Most Surprising" |
| `SADNESS` | Core | Disappointment, grief | "Most Emotional" |
| `ANGER` | Core | Frustration, outrage, hate | "Most Controversial" |
| `FEAR` | Core | Anxiety, concern, worry | "Most Concerning" |
| `FUNNY` | YouTube | Humor, comedy, entertainment | "Funniest" |
| `EDUCATIONAL` | YouTube | Informative, insightful, learning | "Most Educational" |
| `INSPIRING` | YouTube | Motivational, uplifting | "Most Inspiring" |
| `QUESTIONS` | YouTube | Curiosity, seeking info | "Most Discussed" |
| `SUGGESTIONS` | YouTube | Feature requests, ideas | "Most Feedback" |
| `SPAM` | YouTube | Promotional, irrelevant | (excluded from leaderboard) |

### Mapping from Current Categories

```
Current (14) → New (12)
─────────────────────────
PROMOTION → SPAM
SPAM → SPAM
JOY → JOY
SURPRISE → SURPRISE
SADNESS → SADNESS
FEAR → FEAR
LOVE → LOVE
INFORMATIVE → EDUCATIONAL
AGREEMENT → LOVE (merge)
QUESTIONS → QUESTIONS
SUGGESTIONS → SUGGESTIONS
IRRELEVANT → SPAM (merge)
GRATITUDE → LOVE (merge)
PROVOCATION → ANGER
+ NEW: FUNNY, INSPIRING
```

---

## Phase 2 Implementation Plan

### 2.1 Enhanced Video Metadata

**Goal**: Fetch and store rich video information

**Data to Capture**:
```
Video:
├── Basic: title, description, duration, category
├── Stats: viewCount, likeCount, commentCount
├── Media: thumbnailUrl (high quality)
├── Channel: channelId, channelName, channelUrl, subscriberCount
├── Content: transcript (if available), tags
└── Meta: uploadDate, isLive, isFamilySafe
```

**Files to Modify**:
- `prisma/schema.prisma` - Extend Video model
- `services/scrapers/innertube/video.js` - Already fetches most data
- `db/index.js` - Update createVideo function
- `index.js` - Wire video metadata saving

**New Prisma Schema**:
```prisma
model Video {
  id              Int       @id @default(autoincrement())
  youtubeId       String    @unique
  title           String
  description     String?   @db.Text
  thumbnailUrl    String?
  duration        Int?      // seconds
  viewCount       Int?
  likeCount       Int?
  commentCount    Int?
  category        String?
  tags            String[]  // PostgreSQL array
  channelId       String?
  channelName     String?
  channelUrl      String?
  uploadDate      DateTime?
  hasTranscript   Boolean   @default(false)
  analyzedAt      DateTime  @default(now())
  requestCount    Int       @default(1)  // For "most requested"

  // Aggregated emotion scores (computed)
  dominantEmotion String?
  emotionScores   Json?     // {JOY: 0.35, ANGER: 0.12, ...}

  comments        Comment[]
  transcript      Transcript?
}

model Transcript {
  id        Int     @id @default(autoincrement())
  videoId   Int     @unique
  video     Video   @relation(fields: [videoId], references: [id])
  language  String  @default("en")
  content   String  @db.Text
  segments  Json?   // [{start: 0, end: 5, text: "..."}, ...]
}
```

---

### 2.2 Transcript Extraction

**Goal**: Fetch video transcripts for future analysis

**Package**: `youtube-transcript` (most reliable, no API key)

**Implementation**:
```javascript
// services/scrapers/transcript.js
const { YoutubeTranscript } = require('youtube-transcript');

async function getTranscript(videoId) {
  try {
    const segments = await YoutubeTranscript.fetchTranscript(videoId);
    return {
      available: true,
      language: 'en',
      segments: segments,
      fullText: segments.map(s => s.text).join(' ')
    };
  } catch (error) {
    return { available: false, error: error.message };
  }
}
```

**Storage**: Store both full text and segments (for future timestamp-based analysis)

---

### 2.3 Leaderboard API & Frontend

**Goal**: Display top videos by emotion category

**New API Endpoints**:
```
GET /api/leaderboard
  → Returns all leaderboard categories with top 10 each

GET /api/leaderboard/:emotion
  → Returns top 10 videos for specific emotion
  → Query params: ?limit=10&offset=0

GET /api/leaderboard/recent
  → Returns 10 most recently analyzed videos

GET /api/leaderboard/popular
  → Returns 10 most requested/analyzed videos
```

**Database Query Example**:
```sql
-- Top 10 "Funniest" videos
SELECT v.*,
       (v.emotion_scores->>'FUNNY')::float as funny_score
FROM videos v
WHERE v.emotion_scores->>'FUNNY' IS NOT NULL
ORDER BY funny_score DESC
LIMIT 10;
```

**Frontend Components**:
```
public/
├── index.html          (update: add leaderboard section)
├── leaderboard.html    (new: dedicated leaderboard page)
├── video.html          (new: single video detail page)
├── styles.css          (update: leaderboard styles)
└── app.js              (update: leaderboard logic)
```

**Leaderboard UI Wireframe**:
```
┌─────────────────────────────────────────────────────┐
│  🏆 YouTube Video Leaderboard                       │
├─────────────────────────────────────────────────────┤
│  [Funniest] [Most Loved] [Educational] [Inspiring]  │
│  [Controversial] [Recent] [Most Analyzed]           │
├─────────────────────────────────────────────────────┤
│  #1 ┌────────┐ "Video Title Here"                   │
│     │ thumb  │  Channel Name • 1.2M views           │
│     └────────┘  😂 FUNNY: 78% • 234 comments        │
│  ───────────────────────────────────────────────    │
│  #2 ┌────────┐ "Another Video Title"                │
│     │ thumb  │  Channel Name • 500K views           │
│     └────────┘  😂 FUNNY: 65% • 189 comments        │
└─────────────────────────────────────────────────────┘
```

---

### 2.4 Emotion Score Aggregation

**Goal**: Calculate and store emotion distribution per video

**When to Calculate**: After sentiment analysis completes

**Algorithm**:
```javascript
function calculateEmotionScores(comments) {
  const counts = {};
  const total = comments.length;

  comments.forEach(c => {
    counts[c.emotion] = (counts[c.emotion] || 0) + 1;
  });

  const scores = {};
  Object.keys(counts).forEach(emotion => {
    scores[emotion] = Math.round((counts[emotion] / total) * 100) / 100;
  });

  const dominant = Object.keys(scores)
    .reduce((a, b) => scores[a] > scores[b] ? a : b);

  return { scores, dominant };
}
```

**Store in Video record**: `emotionScores` (JSON) and `dominantEmotion` (String)

---

### 2.5 Update Emotion Constants

**File**: `constants/emotions.js`

**New Export**:
```javascript
const EMOTIONS = {
  // Core (Psychological)
  JOY: { id: 'JOY', label: 'Joy', emoji: '😊', color: '#4CAF50' },
  LOVE: { id: 'LOVE', label: 'Love', emoji: '❤️', color: '#E91E63' },
  SURPRISE: { id: 'SURPRISE', label: 'Surprise', emoji: '😮', color: '#FF9800' },
  SADNESS: { id: 'SADNESS', label: 'Sadness', emoji: '😢', color: '#2196F3' },
  ANGER: { id: 'ANGER', label: 'Anger', emoji: '😠', color: '#F44336' },
  FEAR: { id: 'FEAR', label: 'Fear', emoji: '😨', color: '#9C27B0' },

  // YouTube-Specific
  FUNNY: { id: 'FUNNY', label: 'Funny', emoji: '😂', color: '#FFEB3B' },
  EDUCATIONAL: { id: 'EDUCATIONAL', label: 'Educational', emoji: '📚', color: '#607D8B' },
  INSPIRING: { id: 'INSPIRING', label: 'Inspiring', emoji: '✨', color: '#00BCD4' },
  QUESTIONS: { id: 'QUESTIONS', label: 'Questions', emoji: '❓', color: '#3F51B5' },
  SUGGESTIONS: { id: 'SUGGESTIONS', label: 'Suggestions', emoji: '💡', color: '#009688' },
  SPAM: { id: 'SPAM', label: 'Spam', emoji: '🚫', color: '#9E9E9E', hidden: true },
};

const LEADERBOARD_CATEGORIES = [
  { emotion: 'FUNNY', title: 'Funniest', description: 'Videos with the most humorous comments' },
  { emotion: 'LOVE', title: 'Most Loved', description: 'Videos with the most appreciative comments' },
  { emotion: 'EDUCATIONAL', title: 'Most Educational', description: 'Videos with informative discussions' },
  { emotion: 'INSPIRING', title: 'Most Inspiring', description: 'Videos that motivate viewers' },
  { emotion: 'ANGER', title: 'Most Controversial', description: 'Videos sparking heated debates' },
  { emotion: 'SURPRISE', title: 'Most Surprising', description: 'Videos with unexpected content' },
];
```

---

### 2.6 Fix Comment Fetching Issue

**Issue**: Only 59/200+ comments being fetched

**Root Cause**: Likely `MAX_COMMENTS_LIMIT` or pagination not completing

**Investigation Needed**:
- Check `index.js` CONFIG values
- Verify `shouldFetchNext()` logic in scraper
- Add logging to track pagination

**Quick Fix** (in `index.js`):
```javascript
const CONFIG = {
  MAX_COMMENTS_LIMIT: 200,   // Increase from 100
  MAX_BATCHES_LIMIT: 20,     // Increase from 10
  MAX_COMMENT_LENGTH: 1500,  // Increase from 1000
  SENTIMENT_BATCH_SIZE: 25,  // Adjust for API limits
}
```

---

## Implementation Order

### Sprint 1: Foundation (Database & Metadata)
1. Update Prisma schema with new Video fields
2. Update Prisma schema with Transcript model
3. Run database migration
4. Update video.js to return all metadata
5. Update db/index.js createVideo function
6. Fix comment fetching issue (increase limits)

### Sprint 2: Transcript & Emotions
1. Add youtube-transcript package
2. Create transcript service
3. Update emotion constants (new 12-category system)
4. Update Gemini prompt for new emotions
5. Add emotion score aggregation logic

### Sprint 3: Leaderboard API
1. Create leaderboard routes
2. Implement top-by-emotion queries
3. Implement recent/popular queries
4. Add request counting for "most popular"

### Sprint 4: Frontend Enhancement
1. Create leaderboard page
2. Create video detail page
3. Update home page with leaderboard preview
4. Add video cards with thumbnails
5. Mobile-responsive design

---

## File Changes Summary

| File | Action | Description |
|------|--------|-------------|
| `prisma/schema.prisma` | Modify | Add Video fields, Transcript model |
| `constants/emotions.js` | Modify | New 12-category system |
| `services/scrapers/transcript.js` | Create | Transcript extraction |
| `services/scrapers/innertube/video.js` | Modify | Return full metadata |
| `db/index.js` | Modify | Update createVideo, add leaderboard queries |
| `api/routes/leaderboard.js` | Create | Leaderboard endpoints |
| `api/routes/videos.js` | Modify | Add video detail with transcript |
| `api/server.js` | Modify | Register leaderboard routes |
| `index.js` | Modify | Wire transcript, increase limits |
| `public/leaderboard.html` | Create | Leaderboard page |
| `public/video.html` | Create | Video detail page |
| `public/styles.css` | Modify | New components |
| `public/app.js` | Modify | Leaderboard logic |
| `package.json` | Modify | Add youtube-transcript |

---

## Verification Plan

1. **Database**: Run migration, verify new columns exist
2. **Metadata**: Analyze video, check thumbnail/description stored
3. **Transcript**: Analyze video with captions, verify transcript saved
4. **Emotions**: Check new 12 categories working in analysis
5. **Leaderboard API**: `curl /api/leaderboard` returns data
6. **Frontend**: View leaderboard page, click video, see details
7. **End-to-end**: Submit URL → See on leaderboard → Click → View analysis

---

## Future Phases (Out of Scope for Phase 2)

### Phase 3: Creator Dashboard
- Channel-level analytics (all videos)
- Sentiment trends over time
- Comment highlight extraction
- Competitor comparison

### Phase 4: Monetization (Freemium)
- Free: 5 videos/month, basic emotions
- Pro ($9/mo): Unlimited, transcript analysis, export
- Business ($29/mo): API access, bulk analysis

### Phase 5: Advanced Insights
- AI-generated improvement suggestions
- Thumbnail A/B sentiment prediction
- Audience segment analysis
- Integration with YouTube Studio

---

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Transcript not available | Graceful fallback, show "No transcript" |
| Gemini rate limits | Batch smaller, add delay, queue system |
| YouTube blocks scraping | Use rotating user agents, respect rate limits |
| Database growth | Add indexes, consider archiving old data |

---

## Success Metrics

- **Videos analyzed**: Target 1000 in first month
- **Leaderboard visits**: Track page views
- **Return users**: Users analyzing multiple videos
- **Creator feedback**: Qualitative insights from early users
