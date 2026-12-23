# Contributing

```bash
npm install
npm run demo      # the app, with sample data
npm test          # fast, no network
npm run lint
npm run eval      # needs an LLM key; run it if you touch the prompt or emotions
```

The web UI is in `frontend/` and is checked with `npx tsc --noEmit`.

Good places to start:

- Teach it sarcasm. Add hard examples to `demo/library.js` and see what `npm run eval` says.
- Analyse replies, not only top-level comments.
- Show how a video's mood changes over time.

Please don't commit real people's comments. Write invented ones.
