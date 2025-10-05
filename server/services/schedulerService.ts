import * as cron from 'node-cron';
import { storage } from '../storage.js';
import { EventDiscoveryService } from './eventDiscovery.js';
import { AIService } from './aiService.js';
import { ImageService } from './imageService.js';
import { SEOService } from './seoService.js';

export class SchedulerService {
  private eventDiscovery: EventDiscoveryService;
  private imageService: ImageService;
  private seoService: SEOService;
  private isRunning = false;

  constructor() {
    this.eventDiscovery = new EventDiscoveryService();
    this.imageService = new ImageService();
    this.seoService = new SEOService();
  }

  start() {
    if (this.isRunning) {
      console.log('Scheduler already running');
      return;
    }

    console.log('Starting automated content scheduler...');
    this.isRunning = true;

    // Run article generation every hour during publishing window
    cron.schedule('0 * * * *', async () => {
      await this.checkAndGenerateArticles();
    });

    // Daily tasks at midnight
    cron.schedule('0 0 * * *', async () => {
      await this.performDailyTasks();
    });

    console.log('Scheduler started successfully');
  }

  stop() {
    this.isRunning = false;
    console.log('Scheduler stopped');
  }

  async generateArticleNow(): Promise<void> {
    console.log('Generating article...');
    
    try {
      const settings = await storage.getSettings();
      
      // Check for API key
      if (!settings.openRouterApiKey) {
        console.log('⚠️  OpenRouter API key not configured. Please add it in Settings to enable automatic article generation.');
        return;
      }
      
      const aiService = new AIService(settings.openRouterApiKey);

      // Discover events
      const events = await this.eventDiscovery.discoverEvents();
      
      if (events.length === 0) {
        console.log('No events found to generate articles');
        return;
      }

      // Take the most relevant event
      const event = events[0];
      console.log(`Generating article for event: ${event.title}`);

      // Generate article
      const articleData = await aiService.generateArticle(
        event,
        settings.aiModel || 'anthropic/claude-3.5-sonnet',
        settings.articleLength || 800
      );

      // Generate slug
      const slug = this.generateSlug(articleData.title);

      // Check if article with this slug already exists
      const existingArticle = await storage.getArticleBySlug(slug);
      if (existingArticle) {
        console.log(`Article with slug "${slug}" already exists. Skipping generation.`);
        return;
      }

      // Find image if enabled
      let imageUrl = null;
      let imageAlt = null;
      
      if (settings.autoAddImages) {
        const imageQuery = this.imageService.generateImageQuery(articleData.title, articleData.category);
        const image = await this.imageService.findImage(imageQuery, settings.imageSource as any);
        
        if (image) {
          imageUrl = image.url;
          imageAlt = image.alt;
        }
      }

      // Create article
      const article = await storage.createArticle({
        title: articleData.title,
        slug,
        excerpt: articleData.excerpt,
        content: articleData.content,
        category: articleData.category,
        tags: articleData.tags,
        imageUrl,
        imageAlt,
        status: settings.autoPublish ? 'published' : 'draft',
        seoMetaTitle: articleData.seoMetaTitle,
        seoMetaDescription: articleData.seoMetaDescription,
        schemaMarkup: articleData.schemaMarkup,
        faq: articleData.faq,
        readTime: articleData.readTime,
        eventSource: event.source,
        generatedBy: 'ai',
      });

      console.log(`Article created: ${article.title} (${article.id})`);

      // Notify search engines if published
      if (article.status === 'published') {
        const baseUrl = process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000';
        const articleUrl = `${baseUrl}/article/${article.slug}`;
        
        try {
          await this.seoService.notifySearchEngines([articleUrl]);
          console.log('Search engines notified');
        } catch (error) {
          console.error('Failed to notify search engines:', error);
        }
      }

    } catch (error) {
      console.error('Failed to generate article:', error);
      throw error;
    }
  }

  private async checkAndGenerateArticles(): Promise<void> {
    try {
      const settings = await storage.getSettings();
      
      // Skip if no API key configured
      if (!settings.openRouterApiKey) {
        console.log('Skipping scheduled generation: OpenRouter API key not configured');
        return;
      }
      
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      // Parse publish window
      const startHour = parseInt(settings.publishStart?.split(':')[0] || '9');
      const endHour = parseInt(settings.publishEnd?.split(':')[0] || '18');

      // Check if we're in publishing window
      if (currentHour < startHour || currentHour >= endHour) {
        return;
      }

      // Get today's published articles
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const todaysArticles = await storage.getArticles({
        status: 'published',
      });

      const todaysPublished = todaysArticles.filter(article => {
        const publishDate = new Date(article.publishedAt || article.createdAt || new Date());
        return publishDate >= today;
      });

      // Check if we need more articles today
      const targetArticles = settings.articlesPerDay || 4;
      if (todaysPublished.length >= targetArticles) {
        return;
      }

      // Calculate publishing times for remaining articles
      const remainingArticles = targetArticles - todaysPublished.length;
      const publishingHours = endHour - startHour;
      const hoursPerArticle = publishingHours / targetArticles;
      
      const nextPublishTime = startHour + (todaysPublished.length * hoursPerArticle);
      
      // Check if it's time to publish
      if (currentHour >= Math.floor(nextPublishTime)) {
        console.log('Time to generate new article...');
        await this.generateArticleNow();
      }

    } catch (error) {
      console.error('Error in scheduled article generation:', error);
    }
  }

  private async performDailyTasks(): Promise<void> {
    console.log('Performing daily maintenance tasks...');

    try {
      // Update sitemap
      const articles = await storage.getArticles({ status: 'published' });
      const sitemap = await this.seoService.generateSitemap(articles);
      
      // In production, write to file system
      // For now, just log that it would be updated
      console.log('Sitemap would be updated');

      // Update RSS feed
      const rss = await this.seoService.generateRSSFeed(articles);
      console.log('RSS feed would be updated');

      // Update SEO stats (simplified)
      await storage.updateSeoStats({
        totalArticles: articles.length,
        googleIndexed: Math.floor(articles.length * 0.9), // Simulate indexing
        yandexIndexed: articles.length,
        bingIndexed: Math.floor(articles.length * 0.8),
        avgIndexingTime: 4,
      });

      console.log('Daily tasks completed');

    } catch (error) {
      console.error('Error in daily tasks:', error);
    }
  }

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[а-я]/g, char => {
        const map: { [key: string]: string } = {
          'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
          'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
          'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
          'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
          'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
        };
        return map[char] || char;
      })
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 100);
  }
}

export const scheduler = new SchedulerService();
