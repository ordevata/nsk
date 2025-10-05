import { type Article, type InsertArticle, type AdBlock, type InsertAdBlock, type Settings, type InsertSettings, type SeoStats } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Articles
  createArticle(article: InsertArticle): Promise<Article>;
  getArticle(id: string): Promise<Article | undefined>;
  getArticleBySlug(slug: string): Promise<Article | undefined>;
  getArticles(filters?: { status?: string; category?: string; limit?: number; offset?: number }): Promise<Article[]>;
  updateArticle(id: string, updates: Partial<Article>): Promise<Article>;
  deleteArticle(id: string): Promise<void>;
  incrementArticleViews(id: string): Promise<void>;
  
  // Ad Blocks
  createAdBlock(adBlock: InsertAdBlock): Promise<AdBlock>;
  getAdBlock(id: string): Promise<AdBlock | undefined>;
  getAdBlocks(): Promise<AdBlock[]>;
  getActiveAdBlocks(): Promise<AdBlock[]>;
  updateAdBlock(id: string, updates: Partial<AdBlock>): Promise<AdBlock>;
  deleteAdBlock(id: string): Promise<void>;
  incrementAdImpressions(id: string): Promise<void>;
  incrementAdClicks(id: string): Promise<void>;
  
  // Settings
  getSettings(): Promise<Settings>;
  updateSettings(updates: Partial<InsertSettings>): Promise<Settings>;
  
  // SEO Stats
  getSeoStats(): Promise<SeoStats>;
  updateSeoStats(updates: Partial<SeoStats>): Promise<SeoStats>;
}

export class MemStorage implements IStorage {
  private articles: Map<string, Article>;
  private adBlocks: Map<string, AdBlock>;
  private settings: Settings;
  private seoStats: SeoStats;

  constructor() {
    this.articles = new Map();
    this.adBlocks = new Map();
    
    // Initialize default settings
    this.settings = {
      id: randomUUID(),
      cityName: "Новосибирск",
      adminPassword: null,
      articlesPerDay: 4,
      publishStart: "09:00",
      publishEnd: "18:00",
      autoPublish: true,
      aiModel: "anthropic/claude-3.5-sonnet",
      openRouterApiKey: process.env.OPENROUTER_API_KEY || "",
      articleLength: 800,
      useOfficialSites: true,
      useSocialMedia: true,
      useEventCalendars: true,
      useNewsAggregators: false,
      imageSource: "lorem-picsum",
      autoAddImages: true,
      optimizeImages: true,
      enableSchemaOrg: true,
      enableOpenGraph: true,
      enableTwitterCards: true,
      enableIndexNow: true,
      googleSearchConsoleKey: process.env.GOOGLE_SEARCH_CONSOLE_KEY || "",
      bingWebmasterKey: process.env.BING_WEBMASTER_KEY || "",
      yandexWebmasterKey: process.env.YANDEX_WEBMASTER_KEY || "",
      allowGptBot: true,
      allowClaude: true,
      allowPerplexity: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Initialize SEO stats
    this.seoStats = {
      id: randomUUID(),
      totalArticles: 0,
      googleIndexed: 0,
      yandexIndexed: 0,
      bingIndexed: 0,
      avgIndexingTime: 0,
      lastUpdated: new Date(),
    };
  }

  async createArticle(insertArticle: InsertArticle): Promise<Article> {
    const id = randomUUID();
    const now = new Date();
    const article: Article = {
      id,
      title: insertArticle.title,
      slug: insertArticle.slug,
      excerpt: insertArticle.excerpt,
      content: insertArticle.content,
      category: insertArticle.category,
      imageUrl: insertArticle.imageUrl ?? null,
      imageAlt: insertArticle.imageAlt ?? null,
      tags: (insertArticle.tags ?? []) as Article["tags"],
      status: insertArticle.status ?? 'published',
      views: insertArticle.views ?? 0,
      likes: insertArticle.likes ?? 0,
      publishedAt: (insertArticle.status ?? 'published') === 'published' ? now : null,
      scheduledFor: insertArticle.scheduledFor ?? null,
      generatedBy: insertArticle.generatedBy ?? 'ai',
      eventSource: insertArticle.eventSource ?? null,
      seoMetaTitle: insertArticle.seoMetaTitle ?? null,
      seoMetaDescription: insertArticle.seoMetaDescription ?? null,
      schemaMarkup: (insertArticle.schemaMarkup ?? null) as Article["schemaMarkup"],
      faq: (insertArticle.faq ?? null) as Article["faq"],
      readTime: insertArticle.readTime ?? 5,
      createdAt: now,
      updatedAt: now,
    };
    
    this.articles.set(id, article);
    
    // Update stats
    if (article.status === 'published') {
      this.seoStats.totalArticles = (this.seoStats.totalArticles ?? 0) + 1;
    }
    
    return article;
  }

  async getArticle(id: string): Promise<Article | undefined> {
    return this.articles.get(id);
  }

  async getArticleBySlug(slug: string): Promise<Article | undefined> {
    return Array.from(this.articles.values()).find(article => article.slug === slug);
  }

  async getArticles(filters?: { status?: string; category?: string; limit?: number; offset?: number }): Promise<Article[]> {
    let articles = Array.from(this.articles.values());
    
    if (filters?.status) {
      articles = articles.filter(article => article.status === filters.status);
    }
    
    if (filters?.category) {
      articles = articles.filter(article => article.category === filters.category);
    }
    
    // Sort by publishedAt desc
    articles.sort((a, b) => {
      const dateA = a.publishedAt || a.createdAt || new Date();
      const dateB = b.publishedAt || b.createdAt || new Date();
      return dateB.getTime() - dateA.getTime();
    });
    
    if (filters?.offset) {
      articles = articles.slice(filters.offset);
    }
    
    if (filters?.limit) {
      articles = articles.slice(0, filters.limit);
    }
    
    return articles;
  }

  async updateArticle(id: string, updates: Partial<Article>): Promise<Article> {
    const article = this.articles.get(id);
    if (!article) {
      throw new Error('Article not found');
    }
    
    const updatedArticle = { ...article, ...updates, updatedAt: new Date() };
    this.articles.set(id, updatedArticle);
    return updatedArticle;
  }

  async deleteArticle(id: string): Promise<void> {
    const article = this.articles.get(id);
    if (article && article.status === 'published') {
      this.seoStats.totalArticles = Math.max(0, (this.seoStats.totalArticles ?? 0) - 1);
    }
    this.articles.delete(id);
  }

  async incrementArticleViews(id: string): Promise<void> {
    const article = this.articles.get(id);
    if (article) {
      article.views += 1;
      this.articles.set(id, article);
    }
  }

  async createAdBlock(insertAdBlock: InsertAdBlock): Promise<AdBlock> {
    const id = randomUUID();
    const now = new Date();
    const adBlock: AdBlock = {
      ...insertAdBlock,
      id,
      frequency: insertAdBlock.frequency || 'every',
      position: insertAdBlock.position || 'between',
      isActive: insertAdBlock.isActive !== undefined ? insertAdBlock.isActive : true,
      impressions: 0,
      clicks: 0,
      createdAt: now,
      updatedAt: now,
    };
    
    this.adBlocks.set(id, adBlock);
    return adBlock;
  }

  async getAdBlock(id: string): Promise<AdBlock | undefined> {
    return this.adBlocks.get(id);
  }

  async getAdBlocks(): Promise<AdBlock[]> {
    return Array.from(this.adBlocks.values());
  }

  async getActiveAdBlocks(): Promise<AdBlock[]> {
    return Array.from(this.adBlocks.values()).filter(ad => ad.isActive);
  }

  async updateAdBlock(id: string, updates: Partial<AdBlock>): Promise<AdBlock> {
    const adBlock = this.adBlocks.get(id);
    if (!adBlock) {
      throw new Error('Ad block not found');
    }
    
    const updatedAdBlock = { ...adBlock, ...updates, updatedAt: new Date() };
    this.adBlocks.set(id, updatedAdBlock);
    return updatedAdBlock;
  }

  async deleteAdBlock(id: string): Promise<void> {
    this.adBlocks.delete(id);
  }

  async incrementAdImpressions(id: string): Promise<void> {
    const adBlock = this.adBlocks.get(id);
    if (adBlock) {
      adBlock.impressions += 1;
      this.adBlocks.set(id, adBlock);
    }
  }

  async incrementAdClicks(id: string): Promise<void> {
    const adBlock = this.adBlocks.get(id);
    if (adBlock) {
      adBlock.clicks += 1;
      this.adBlocks.set(id, adBlock);
    }
  }

  async getSettings(): Promise<Settings> {
    return this.settings;
  }

  async updateSettings(updates: Partial<InsertSettings>): Promise<Settings> {
    this.settings = { ...this.settings, ...updates, updatedAt: new Date() };
    return this.settings;
  }

  async getSeoStats(): Promise<SeoStats> {
    return this.seoStats;
  }

  async updateSeoStats(updates: Partial<SeoStats>): Promise<SeoStats> {
    this.seoStats = { ...this.seoStats, ...updates, lastUpdated: new Date() };
    return this.seoStats;
  }
}

import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";
import { articles as articlesTable, adBlocks as adBlocksTable, settings as settingsTable, seoStats as seoStatsTable } from "@shared/schema";

export class DbStorage implements IStorage {
  async createArticle(insertArticle: InsertArticle): Promise<Article> {
    const now = new Date();
    const articleData: any = {
      ...insertArticle,
      publishedAt: insertArticle.status === 'published' ? now : null,
    };
    
    const [article] = await db.insert(articlesTable).values(articleData).returning();
    
    if (article && article.status === 'published') {
      const stats = await this.getSeoStats();
      await this.updateSeoStats({
        totalArticles: (stats.totalArticles || 0) + 1,
      });
    }
    
    return article;
  }

  async getArticle(id: string): Promise<Article | undefined> {
    const [article] = await db.select().from(articlesTable).where(eq(articlesTable.id, id));
    return article;
  }

  async getArticleBySlug(slug: string): Promise<Article | undefined> {
    const [article] = await db.select().from(articlesTable).where(eq(articlesTable.slug, slug));
    return article;
  }

  async getArticles(filters?: { status?: string; category?: string; limit?: number; offset?: number }): Promise<Article[]> {
    let query = db.select().from(articlesTable);
    
    const conditions = [];
    if (filters?.status) {
      conditions.push(eq(articlesTable.status, filters.status));
    }
    if (filters?.category) {
      conditions.push(eq(articlesTable.category, filters.category));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    query = query.orderBy(desc(articlesTable.publishedAt)) as any;
    
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    if (filters?.offset) {
      query = query.offset(filters.offset) as any;
    }
    
    return await query;
  }

  async updateArticle(id: string, updates: Partial<Article>): Promise<Article> {
    const [article] = await db.update(articlesTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(articlesTable.id, id))
      .returning();
    
    if (!article) {
      throw new Error('Article not found');
    }
    
    return article;
  }

  async deleteArticle(id: string): Promise<void> {
    const article = await this.getArticle(id);
    if (article && article.status === 'published') {
      const stats = await this.getSeoStats();
      await this.updateSeoStats({
        totalArticles: Math.max(0, (stats.totalArticles || 0) - 1),
      });
    }
    await db.delete(articlesTable).where(eq(articlesTable.id, id));
  }

  async incrementArticleViews(id: string): Promise<void> {
    const article = await this.getArticle(id);
    if (article) {
      await db.update(articlesTable)
        .set({ views: article.views + 1 })
        .where(eq(articlesTable.id, id));
    }
  }

  async createAdBlock(insertAdBlock: InsertAdBlock): Promise<AdBlock> {
    const [adBlock] = await db.insert(adBlocksTable).values(insertAdBlock).returning();
    return adBlock;
  }

  async getAdBlock(id: string): Promise<AdBlock | undefined> {
    const [adBlock] = await db.select().from(adBlocksTable).where(eq(adBlocksTable.id, id));
    return adBlock;
  }

  async getAdBlocks(): Promise<AdBlock[]> {
    return await db.select().from(adBlocksTable);
  }

  async getActiveAdBlocks(): Promise<AdBlock[]> {
    return await db.select().from(adBlocksTable).where(eq(adBlocksTable.isActive, true));
  }

  async updateAdBlock(id: string, updates: Partial<AdBlock>): Promise<AdBlock> {
    const [adBlock] = await db.update(adBlocksTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(adBlocksTable.id, id))
      .returning();
    
    if (!adBlock) {
      throw new Error('Ad block not found');
    }
    
    return adBlock;
  }

  async deleteAdBlock(id: string): Promise<void> {
    await db.delete(adBlocksTable).where(eq(adBlocksTable.id, id));
  }

  async incrementAdImpressions(id: string): Promise<void> {
    const adBlock = await this.getAdBlock(id);
    if (adBlock) {
      await db.update(adBlocksTable)
        .set({ impressions: adBlock.impressions + 1 })
        .where(eq(adBlocksTable.id, id));
    }
  }

  async incrementAdClicks(id: string): Promise<void> {
    const adBlock = await this.getAdBlock(id);
    if (adBlock) {
      await db.update(adBlocksTable)
        .set({ clicks: adBlock.clicks + 1 })
        .where(eq(adBlocksTable.id, id));
    }
  }

  async getSettings(): Promise<Settings> {
    const [settings] = await db.select().from(settingsTable).limit(1);
    
    if (!settings) {
      // Create default settings if none exist
      const [newSettings] = await db.insert(settingsTable).values({
        cityName: "Новосибирск",
        adminPassword: null,
        articlesPerDay: 4,
        publishStart: "09:00",
        publishEnd: "18:00",
        autoPublish: true,
        aiModel: "anthropic/claude-3.5-sonnet",
        openRouterApiKey: process.env.OPENROUTER_API_KEY || "",
        articleLength: 800,
        useOfficialSites: true,
        useSocialMedia: true,
        useEventCalendars: true,
        useNewsAggregators: false,
        imageSource: "lorem-picsum",
        autoAddImages: true,
        optimizeImages: true,
        enableSchemaOrg: true,
        enableOpenGraph: true,
        enableTwitterCards: true,
        enableIndexNow: true,
        googleSearchConsoleKey: process.env.GOOGLE_SEARCH_CONSOLE_KEY || "",
        bingWebmasterKey: process.env.BING_WEBMASTER_KEY || "",
        yandexWebmasterKey: process.env.YANDEX_WEBMASTER_KEY || "",
        allowGptBot: true,
        allowClaude: true,
        allowPerplexity: true,
      }).returning();
      return newSettings;
    }
    
    // Fallback to environment variables if keys are empty in DB
    return {
      ...settings,
      openRouterApiKey: settings.openRouterApiKey || process.env.OPENROUTER_API_KEY || "",
      googleSearchConsoleKey: settings.googleSearchConsoleKey || process.env.GOOGLE_SEARCH_CONSOLE_KEY || "",
      bingWebmasterKey: settings.bingWebmasterKey || process.env.BING_WEBMASTER_KEY || "",
      yandexWebmasterKey: settings.yandexWebmasterKey || process.env.YANDEX_WEBMASTER_KEY || "",
    };
  }

  async updateSettings(updates: Partial<InsertSettings>): Promise<Settings> {
    const currentSettings = await this.getSettings();
    const [settings] = await db.update(settingsTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(settingsTable.id, currentSettings.id))
      .returning();
    
    if (!settings) {
      throw new Error('Failed to update settings');
    }
    
    return settings;
  }

  async getSeoStats(): Promise<SeoStats> {
    const [stats] = await db.select().from(seoStatsTable).limit(1);
    
    if (!stats) {
      // Create default stats if none exist
      const [newStats] = await db.insert(seoStatsTable).values({
        totalArticles: 0,
        googleIndexed: 0,
        yandexIndexed: 0,
        bingIndexed: 0,
        avgIndexingTime: 0,
      }).returning();
      return newStats;
    }
    
    return stats;
  }

  async updateSeoStats(updates: Partial<SeoStats>): Promise<SeoStats> {
    const currentStats = await this.getSeoStats();
    const [stats] = await db.update(seoStatsTable)
      .set({ ...updates, lastUpdated: new Date() })
      .where(eq(seoStatsTable.id, currentStats.id))
      .returning();
    return stats;
  }
}

export const storage = new DbStorage();
