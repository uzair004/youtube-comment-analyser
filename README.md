# YouTube Comment Analyser

[![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat-square)](https://github.com/prettier/prettier)

Analyze sentiment and emotions in YouTube comments using AI. This tool scrapes comments from YouTube videos and classifies them into emotion categories (Joy, Surprise, Sadness, Fear, Love, etc.) using Google's Gemini API.

## Features

- Scrape comments from any YouTube video
- Sentiment analysis using Gemini AI
- 14 emotion categories (Joy, Surprise, Sadness, Fear, Love, Gratitude, Questions, Suggestions, etc.)
- Web UI for easy interaction
- PostgreSQL database for storing analysis results
- Docker support for easy local development

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Node.js](https://nodejs.org/) v20+ (for local development without Docker)
- [Gemini API Key](https://aistudio.google.com/app/apikey) (free tier available)

## Local Development Setup

### 1. Clone the repository

```bash
git clone https://github.com/uzair004/youtube-comment-analyser.git
cd youtube-comment-analyser
```

### 2. Set up environment variables

```bash
cp .env.sample .env
```

Edit `.env` and add your Gemini API key:

```env
# Database (port 5433 to avoid conflicts)
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/youtube_comments

# API Keys (Gemini is required)
GEMINI_API_KEY=your_gemini_api_key_here

# Server (port 3456 to avoid conflicts)
PORT=3456
```

### 3. Start Docker containers

```bash
# Start PostgreSQL and the app
npm run docker:up

# Check logs (optional)
npm run docker:logs
```

This starts:
- **App**: http://localhost:3456
- **PostgreSQL**: localhost:5433

### 4. Initialize the database

```bash
# Push the Prisma schema to the database
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/youtube_comments npx prisma db push
```

### 5. Open the application

Open your browser and navigate to:

```
http://localhost:3456
```

### 6. Analyze a video

1. Paste a YouTube URL (e.g., `https://www.youtube.com/watch?v=dQw4w9WgXcQ`)
2. Click "Analyze"
3. Wait for the analysis to complete
4. View comments grouped by emotion category

## Development without Docker

If you prefer to run without Docker:

### 1. Install dependencies

```bash
npm install
```

### 2. Set up PostgreSQL

Make sure you have PostgreSQL running locally, then update `DATABASE_URL` in `.env`:

```env
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/youtube_comments
```

### 3. Initialize database

```bash
npx prisma db push
npx prisma generate
```

### 4. Start the server

```bash
npm run dev
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm start` | Start the production server |
| `npm run dev` | Start development server with auto-reload |
| `npm run docker:up` | Start Docker containers |
| `npm run docker:down` | Stop Docker containers |
| `npm run docker:build` | Rebuild Docker containers |
| `npm run docker:logs` | View Docker container logs |
| `npm run db:push` | Push Prisma schema to database |
| `npm run db:studio` | Open Prisma Studio (database GUI) |
| `npm run lint` | Run ESLint |
| `npm run make-all-pretty` | Format code with Prettier |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/analyze` | Analyze a YouTube video's comments |
| `GET` | `/api/videos` | List all analyzed videos |
| `GET` | `/api/videos/:id` | Get video with comments by emotion |
| `GET` | `/api/videos/:id/emotions` | Get emotion summary for a video |
| `GET` | `/api/health` | Health check endpoint |

## Project Structure

```
youtube-comment-analyser/
├── api/                    # Express API server
│   ├── server.js
│   └── routes/
├── db/                     # Database layer (Prisma)
├── prisma/                 # Prisma schema
├── public/                 # Frontend UI
├── services/               # Core services
│   ├── scrapers/          # YouTube comment scrapers
│   └── sentiment_analysers/ # AI sentiment analysis
├── service_managers/       # Service orchestration
├── constants/              # Emotion enums
└── docker-compose.yml      # Docker configuration
```

## Configuration

- **Comment limit**: 100 comments per video (configurable in `index.js`)
- **Batch size**: 20 comments per API call
- **Max comment length**: 1000 characters

## Troubleshooting

### Port already in use

The app uses non-standard ports to avoid conflicts:
- App: 3456 (instead of 3000)
- PostgreSQL: 5433 (instead of 5432)

If still conflicting, update ports in `docker-compose.yml` and `.env`.

### Database connection issues

```bash
# Check if PostgreSQL container is running
docker ps

# View database logs
docker-compose logs db
```

### Gemini API rate limits

The free tier has limits (15 requests/minute). If you hit rate limits:
- Wait a minute and try again
- Reduce the number of comments analyzed

## License

ISC
