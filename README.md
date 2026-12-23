<p align="center"><img src="docs/assets/hero.svg" alt="Crowdtone: 240 grey dots, one per comment, sort themselves into twelve columns by emotion" width="100%"></p>

**Paste a YouTube link. See how people really reacted.**

A video can have 214,000 likes and a comment section full of dread. Crowdtone goes by the comments: it reads them, tags each one with a feeling, and shows you the reaction to the video. Who loved it, who's angry, who's asking for more.

▶ [Watch the 33-second explainer](docs/assets/explainer.mp4)

## Try it now

You need [Node 20+](https://nodejs.org). No API key, no database, no Docker.

```bash
git clone https://github.com/uzair004/youtube-comment-analyser.git
cd youtube-comment-analyser
npm install       # downloads the libraries it needs
npm run demo      # starts everything
```

Open **http://localhost:3001**. You get ten videos to poke at, from an AI boss predicting the end of office work to a cat reviewing cardboard boxes.

<img src="docs/assets/demo.gif" alt="Pasting a video link, clicking Analyze, and seeing the reaction to the video: the verdict, every comment sorted by emotion, then a comparison of two videos" width="100%">

<sub>Every video and comment in the demo is invented, so no real person's words ship with this repo.</sub>

## Use it on real videos

Get one free key from [Gemini](https://aistudio.google.com/apikey), [Groq](https://console.groq.com/keys) or [Cerebras](https://cloud.cerebras.ai), then:

```bash
npm run setup          # writes .env with fresh secrets
# open .env and paste your key in
npm run demo           # real links now work too, but nothing is saved
```

You choose how many comments it reads, right under the link box. The default and the maximum are two lines in `.env`.

To keep your results, run it with Docker and a real Postgres instead:

```bash
npm run docker:up      # http://localhost:3001
```

## What you could ask it

| If you are... | Ask... |
|---|---|
| a creator | What did they love, and what do they want next? |
| about to post on a touchy topic | How did the comments go for the last person who tried? |
| a researcher or journalist | Is this audience angry, or are three people angry very loudly? |
| choosing a tutorial | Are the comments "this saved me" or "this is out of date"? |
| a developer | What does this look like as JSON? ([API](docs/API.md)) |

## What happens to a link

```mermaid
flowchart LR
    A([YouTube link]) --> B[Top comments<br/>+ captions]
    B --> C{{LLM names a feeling<br/>50 comments at a time}}
    C --> D[(Postgres)]
    D --> E[The room<br/>leaderboards<br/>compare]
    D --> F[PNG · PDF · CSV<br/>REST API]
```

Two details that matter more than they look:

- **Labels can't slide.** The model must return each comment's number with its feeling. If it skips one, that comment is marked unknown instead of shifting every label after it.
- **One key is enough, three are better.** If a provider is rate-limited or returns nonsense, the next one takes the batch.

More in [how it works](docs/HOW-IT-WORKS.md).

## Does it get the feeling right?

`npm run eval` sends the 240 demo comments to the model and compares its answers with the feeling each was written to express. Last run, on `gemini-flash-lite-latest`: **240 of 240**.

Don't read that as "it's never wrong". The demo comments are clear and in English, so this only shows the prompt works. Real ones bring heavier sarcasm, in-jokes and mixed languages, so expect it to do worse, and read the comments behind any number you plan to quote.

## The honest timeline

<img src="docs/assets/timeline.svg" alt="Commits per month: a busy October 2024, zero in all of 2025, then 275 in February 2026" width="100%">

Started in 2024 as a scraper and a prompt. Abandoned for all of 2025. Finished in 2026.

Still unfinished: the blog and newsletter have an API but no content behind them, card payments are a stub, usage stats have endpoints but nothing records to them yet, and there is no email sending, so new accounts skip verification.

## Built with

Next.js 15, React 19, Express, Prisma, Postgres, the AI SDK and [YouTube.js](https://github.com/LuanRT/YouTube.js).

Comments come from YouTube's internal API, not the official one. That can break without notice, and YouTube's terms restrict automated access, so check them before you rely on this.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT licence](LICENSE)
