# Technology Stack

**Analysis Date:** 2026-02-21

## Languages

**Primary:**
- JavaScript/Node.js - Backend API and CLI utilities
- TypeScript - Frontend type safety (React components)
- SQL - PostgreSQL database

**Secondary:**
- JSX/TSX - React component markup

## Runtime

**Environment:**
- Node.js 20 (Alpine) - Server and backend
- Next.js 15.1.0 runtime - Frontend SSR/static generation

**Package Manager:**
- npm 10.x (inferred from Node 20)
- Lockfile: `package-lock.json` (present and committed)

## Frameworks

**Core:**
- Express.js 4.18.2 - REST API server
- Next.js 15.1.0 - React SSR framework (frontend)
- React 19.0.0 - UI component library
- React DOM 19.0.0 - DOM rendering

**Testing:**
- No testing framework configured (test script currently disabled)

**Build/Dev:**
- Tailwind CSS 4.0.0 - Utility CSS framework
- TypeScript 5.0.0 - Type checking
- ESLint 9.x - Code linting (JavaScript and Next.js configs)
- Prettier 3.3.3 - Code formatting
- Prisma 5.10.0 - ORM and database client

## Key Dependencies

**Critical:**
- `@google/generative-ai` 0.21.0 - Google Gemini API client for sentiment analysis
- `@prisma/client` 5.10.0 - Type-safe database access and schema management
- `prisma` 5.10.0 (dev) - Database schema management and migrations

**YouTube Integration:**
- `youtubei.js` 10.5.0 - YouTube API scraper library (primary comment source)
- `youtube-transcript` 1.2.1 - YouTube transcript extraction
- `youtube-transcript-plus` 1.1.2 - Enhanced transcript extraction
- `youtube-captions-scraper` 2.0.3 - Caption/subtitle scraping
- `youtube-caption-extractor` 1.9.1 - Caption extraction utility

**Security:**
- `bcryptjs` 3.0.3 - Password hashing
- `jsonwebtoken` 9.0.3 - JWT token generation and verification
- `helmet` 8.1.0 - HTTP security headers middleware

**Middleware/Utilities:**
- `express-rate-limit` 8.2.1 - API rate limiting
- `cors` 2.8.5 - Cross-origin resource sharing
- `cookie-parser` 1.4.7 - Cookie parsing
- `axios` 1.7.7 - HTTP client (likely unused, not found in active code)
- `dotenv` 16.4.5 - Environment variable loading

**Frontend Utilities:**
- `downloadjs` 1.4.7 - Client-side file download
- `html-to-image` 1.11.13 - Convert HTML to image for export

**Optional/Alternative:**
- `openai` (mentioned in env, not in dependencies) - OpenAI API alternative (future)
- `hugging-face-api` (mentioned in env) - HuggingFace API alternative (future)

## Configuration

**Environment:**
- Development: `.env` file with local PostgreSQL (port 5433)
- Production: Environment variables via Docker Compose or container orchestration
- See `.env.example` for all required variables
- Key env vars: `DATABASE_URL`, `GEMINI_API_KEY(S)`, `YOUTUBE_API_KEY`, `NODE_ENV`, `PORT`

**Build:**
- `next.config.js` - Frontend Next.js configuration (remote image patterns for YouTube thumbnails)
- `tsconfig.json` (root and frontend) - TypeScript compiler options
- `eslint.config.js` - ESLint rules and configuration
- `.prettierrc` - Code formatting rules
- `postcss.config.mjs` - PostCSS/Tailwind CSS configuration (frontend)

**Database:**
- `prisma/schema.prisma` - Schema definition for PostgreSQL
- Uses Prisma migrations for schema changes

## Platform Requirements

**Development:**
- Node.js 20 or compatible
- PostgreSQL 16+ (can run via Docker)
- npm or compatible package manager
- Modern code editor (VS Code recommended)

**Production:**
- Docker and Docker Compose (orchestration)
- PostgreSQL 16+ database service
- Environment variable secrets management
- HTTPS reverse proxy (Nginx/Apache) - frontend-facing
- Node.js 20 Alpine container for backend

**Deployment Target:**
- Docker containers (primary)
- Can be deployed to any container orchestration platform (Kubernetes, AWS ECS, etc.)
- Frontend: Static site generation + server-side rendering via Next.js
- Backend: Express.js Node process with persistent database connection

---

*Stack analysis: 2026-02-21*
