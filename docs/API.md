# API

Base URL: `http://localhost:3456/api`. Try these while `npm run demo` is running.

```bash
# One video, comments grouped by feeling
curl localhost:3456/api/videos/demo-aijob1

# The funniest comment sections
curl "localhost:3456/api/leaderboard/funny?limit=3"

# Analyse a new video (needs an LLM key in .env)
curl -X POST localhost:3456/api/analyze \
  -H 'Content-Type: application/json' \
  -d '{"url": "https://www.youtube.com/watch?v=aircAruvnKk", "maxComments": 500}'
```

| Method | Path | Returns |
|---|---|---|
| `POST` | `/analyze` | Full analysis, or the stored one if the video was seen before |
| `GET` | `/videos` | Every analysed video |
| `GET` | `/videos/:id` | Video plus comments grouped by feeling |
| `GET` | `/videos/:id/emotions` | Comment count per feeling |
| `GET` | `/videos/:id/related` | Videos with the most similar mix of feelings |
| `GET` | `/videos/:id/transcript-insights` | Key points, tone, topics |
| `GET` | `/leaderboard` | Top videos in each category |
| `GET` | `/leaderboard/:emotion` | Top videos for one feeling |
| `GET` | `/leaderboard/recent`, `/leaderboard/popular` | Newest, most requested |
| `GET` | `/health` | Status, and whether new analyses are possible |

`:id` is a YouTube ID or a database ID. `maxComments` is optional and capped by `COMMENTS_MAX`.

**Limits.** Ten requests to `/analyze` an hour per IP address. Reads are far looser.

**Accounts.** The web UI has sign-up and API keys, sent as an `X-API-Key` header. Account, key, credit, usage and admin routes are under `/api/v1`; see [`api/routes/`](../api/routes).
