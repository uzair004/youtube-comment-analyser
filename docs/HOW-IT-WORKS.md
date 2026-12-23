# How it works

The five-minute version, for anyone picking this up cold.

## The path of one link

1. **You paste a link.** The web UI sends it to `POST /api/analyze`.
2. **Seen it before?** If the video is already in the database, you get the stored result, unless you ask for more comments than were read last time.
3. **Collect.** [YouTube.js](https://github.com/LuanRT/YouTube.js) fetches the title, stats and top comments. You choose how many: 200 unless you say otherwise.
4. **Classify.** Comments go to the model in batches of 50, so 200 comments cost four requests and 1,000 cost twenty.
5. **Tally.** Each feeling's share is counted. The largest becomes the video's verdict.
6. **Read the captions.** If the video has them, one more request pulls out key points, tone and topics. If this step fails, the comment analysis is still saved.

## The twelve feelings

| Core emotions | YouTube-shaped ones |
|---|---|
| Joy, Love, Surprise, Sadness, Anger, Fear | Funny, Educational, Inspiring, Questions, Suggestions, Spam |

Plain positive/negative hides the useful part. "This changed my life" and "please do bread next" are both positive, but a creator would act on them very differently. The list lives in [`constants/emotions.js`](../constants/emotions.js), and the prompt is built from it.

## Where things live

| Path | What it does |
|---|---|
| [`index.js`](../index.js) | The pipeline above, start to finish |
| [`services/llm/`](../services/llm) | Provider fallback, prompts, output schemas |
| [`services/scrapers/`](../services/scrapers) | Comments, video details, captions |
| [`api/`](../api) | Express routes, auth, rate limits, credits |
| [`db/`](../db), [`prisma/`](../prisma) | Queries and schema |
| [`frontend/`](../frontend) | Next.js web UI on port 3001 |
| [`demo/`](../demo) | The invented library and the model's stored answers |
| [`public/`](../public) | The original plain-HTML UI, still served on port 3456 |

## How the demo needs nothing installed

`npm run demo` starts [PGlite](https://pglite.dev), which is Postgres compiled to run inside Node, in memory. The app connects to it like any other Postgres. The model's answers for the demo comments are saved in `demo/answers.json`, so no key is needed.

## Settings

All of them are in [`.env.example`](../.env.example). Two worth knowing:

- `COMMENTS_DEFAULT` and `COMMENTS_MAX` set how many comments are read per video, and the most anyone can ask for. Raise the maximum as far as your LLM quota allows.
- Transcript insights are open to everyone by default. `PREMIUM_GATING=true` locks them to users on the premium plan.
