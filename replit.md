# Overview

This is an automated content publishing platform for Novosibirsk city events. The application automatically discovers local events from various sources, generates SEO-optimized articles using AI, and publishes them on a schedule. It includes an admin dashboard for managing articles, advertisements, and system settings.

The platform is built as a full-stack web application with a React frontend and Express backend, using PostgreSQL for data persistence and OpenRouter AI for content generation.

# User Preferences

Preferred communication style: Simple, everyday language.

# Recent Changes (October 2025)

**SEO & Metadata Enhancements:**
- Added comprehensive SEO meta tag management on ArticlePage
- Implemented Open Graph tags (og:title, og:description, og:url, og:type, og:image) for social sharing
- Added Twitter Card tags for Twitter/X social sharing optimization
- Meta tags now properly save and restore original values on navigation (prevents stale article metadata)
- Added default site-wide meta description in index.html
- FAQ sections now render with proper FAQPage Schema.org markup for enhanced SEO

**Image Service Updates:**
- Replaced deprecated Unsplash Source API with Lorem Picsum
- Images now use deterministic seeding for consistency: https://picsum.photos/seed/{query}/800/600
- Updated existing articles in database to use new image URLs
- Fallback chain: Lorem Picsum → Unsplash API → Pexels → Pixabay

**Header Branding:**
- Updated header text to "Создано при поддержке Центра DEVATA" (correct Russian grammar)
- Increased DEVATA logo size to h-12 for better visibility
- Logo links to devata.ru

**AI Content Generation:**
- All AI-generated articles include native DEVATA Center mentions
- **NEW: AI автоматически изучает последние события Центра DEVATA** перед написанием каждой статьи
- Система парсит devata.ru и получает актуальную информацию о мероприятиях центра
- Упоминания центра теперь контекстуальные и соответствуют сути центра
- Telegram channel links embedded in content:
  - Anton Geft's "Ассистент Долголетия": https://t.me/MrGeft
  - Olga Geft's "Между нами...❤️": https://t.me/mezdunami_stolga
- FAQ generation (3 Q&A pairs per article) with FAQPage schema

**Technical Improvements:**
- ArticlePage useEffect tracks created meta tags and original values
- Proper cleanup on component unmount prevents metadata pollution
- Database migration added FAQ JSON column to articles table
- All e2e tests passing

# System Architecture

## Frontend Architecture

**Technology Stack:**
- React 18 with TypeScript for UI components
- Wouter for client-side routing (lightweight alternative to React Router)
- TanStack Query (React Query) for server state management and data fetching
- Shadcn UI component library built on Radix UI primitives
- Tailwind CSS for styling with custom design tokens

**Design Patterns:**
- Component-based architecture with reusable UI components in `/client/src/components/ui`
- Page-level components in `/client/src/pages` for main application views
- Custom hooks for shared logic (`use-mobile`, `use-toast`)
- Path aliases for clean imports (`@/` for client src, `@shared/` for shared code)

**Key Features:**
- Admin dashboard with sections for articles, ads, analytics, settings, and SEO management
- Article editing with full CRUD capabilities in admin panel
- Public-facing article display with pagination and 9-category filtering (культура, спорт, бизнес, образование, развлечения, наука, искусство, куда сходить)
- Header branding: "Создано при поддержке Центра DEVATA" with clickable logo (h-12) linking to devata.ru
- Native DEVATA Center mentions in each article with Telegram channel links
- Analytics dashboard with visitor tracking, top articles, and category statistics
- Dynamic ad block rendering with frequency-based placement
- Comprehensive SEO: meta tags, Open Graph, Twitter Cards, Schema.org (Article + FAQPage)
- FAQ generation for each article (3 Q&A pairs)
- Automated internal linking for improved SEO
- Duplicate article prevention through slug verification
- XML Sitemap, RSS feed, and JSON feed generation

## Backend Architecture

**Technology Stack:**
- Express.js server with TypeScript
- Drizzle ORM for database interactions with PostgreSQL
- Neon Database serverless PostgreSQL (@neondatabase/serverless)
- Node-cron for scheduled task automation
- Cheerio for web scraping event sources

**Storage Layer:**
- PostgreSQL database storage via `DbStorage` class for production persistence
- In-memory storage (`MemStorage`) available for testing
- Implements `IStorage` interface for storage abstraction
- Database schema defined in `/shared/schema.ts` using Drizzle ORM

**Core Services:**

1. **AI Service (`aiService.ts`):**
   - Integrates with OpenRouter API (Claude 3.5 Sonnet) for AI content generation
   - **Автоматически изучает последние события Центра DEVATA** перед генерацией каждой статьи:
     - Парсит сайт devata.ru для получения актуальной информации
     - Извлекает информацию о последних мероприятиях, обучениях и программах центра
     - Использует эту информацию для создания контекстуальных упоминаний
   - Generates full articles from discovered events with native DEVATA Center mentions
   - Includes Telegram channel links: Anton Geft (https://t.me/MrGeft) and Olga Geft (https://t.me/mezdunami_stolga)
   - Адаптирует упоминания DEVATA под тему статьи (здоровье→программы оздоровления, культура→духовное развитие, и т.д.)
   - Creates SEO metadata and Schema.org structured data
   - Generates FAQ (3 questions/answers) for each article with FAQPage Schema markup

2. **Event Discovery Service (`eventDiscovery.ts`):**
   - Primary source: KudaGo API (https://kudago.com/public-api/v1.4/events/) for Novosibirsk (location code: nsk)
   - Fetches up to 20 upcoming events with details (title, description, place, dates, categories)
   - Fallback: 10 diverse sample events covering all categories when API unavailable
   - Sample events include: exhibitions, concerts, sports, business forums, science lectures, education, festivals, quests, theater
   - Deduplicates and scores events by relevance
   - Duplicate prevention: checks existing article slugs before generation

3. **Image Service (`imageService.ts`):**
   - Uses Lorem Picsum free service for reliable image delivery (replaced deprecated Unsplash Source)
   - Generates consistent images using query-based seeding
   - Fallback to API-based search when keys are available (Unsplash, Pexels, Pixabay)
   - Returns optimized images with proper attribution

4. **Scheduler Service (`schedulerService.ts`):**
   - Runs hourly to check if articles should be generated
   - Respects publishing windows (start/end times, default 09:00-18:00)
   - Manages daily article quotas (default 4 articles/day)
   - Orchestrates event discovery, AI generation, and image selection
   - Gracefully skips generation when OpenRouter API key not configured
   - Creates AIService with fresh credentials from settings on each run

5. **SEO Service (`seoService.ts`):**
   - Generates XML sitemap for search engines
   - Creates RSS feed for content syndication
   - Produces JSON Feed for modern feed readers
   - Handles search engine indexing notifications

6. **Internal Linking Service (`internalLinking.ts`):**
   - Automatically creates links between related articles
   - Analyzes content for keyword matching and relevance
   - Scores articles by category, tags, and semantic similarity
   - Limits to 5 internal links per article
   - Uses regex matching with boundary detection to prevent nested anchor tags
   - Tries all keywords from related article titles for maximum link opportunities
   - Improves SEO through strategic cross-linking

**API Structure:**
- RESTful endpoints under `/api/*`
- CRUD operations for articles, ad blocks, and settings
- Special endpoints for article generation and SEO feeds
- Request logging middleware for API monitoring

## Data Models

**Articles Table:**
- Content fields: title, slug, excerpt, content, category, tags
- Metadata: status (published/draft/scheduled), views, likes
- SEO fields: meta title, description, Schema.org markup
- AI tracking: generatedBy, eventSource
- Timestamps: publishedAt, scheduledFor, createdAt, updatedAt

**Ad Blocks Table:**
- Configuration: name, content (HTML), position, frequency
- Analytics: impressions, clicks, isActive flag

**Settings Table:**
- Publishing config: articlesPerDay, publishStart/End times, autoPublish
- AI config: model selection, image source preferences
- SEO config: bot permissions, IndexNow API integration

**SEO Stats Table:**
- Search engine indexing status
- Article performance metrics
- Bot crawl permissions

## External Dependencies

**AI & Content Generation:**
- OpenRouter API (anthropic/claude-3.5-sonnet) - Article generation and content creation
- Environment variable: `OPENROUTER_API_KEY`

**Image Services:**
- Unsplash Source (free, no API key) - Primary fallback using URL-based service
- Unsplash API - Enhanced image search (optional)
- Pexels API - Alternative image source (optional)
- Pixabay API - Alternative image source (optional)
- Environment variables: `UNSPLASH_API_KEY`, `PIXABAY_API_KEY` (optional)

**Database:**
- Neon PostgreSQL serverless database
- Environment variable: `DATABASE_URL`
- Drizzle ORM for schema management and queries

**Web Scraping:**
- Cheerio library for HTML parsing
- Target sites: novosibnovinki.ru, ngs.ru, sibnet.ru

**SEO & Indexing:**
- Google Search Console (planned integration)
- Yandex Webmaster (planned integration)
- Bing Webmaster Tools (planned integration)
- IndexNow API for instant indexing

**Build & Development:**
- Vite for frontend bundling and dev server
- esbuild for backend compilation
- Replit-specific plugins for development experience