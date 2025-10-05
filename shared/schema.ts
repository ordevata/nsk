import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const articles = pgTable("articles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  excerpt: text("excerpt").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url"),
  imageAlt: text("image_alt"),
  tags: json("tags").$type<string[]>().default([]),
  status: text("status").notNull().default("published"), // published, draft, scheduled
  views: integer("views").notNull().default(0),
  likes: integer("likes").notNull().default(0),
  publishedAt: timestamp("published_at").defaultNow(),
  scheduledFor: timestamp("scheduled_for"),
  generatedBy: text("generated_by").default("ai"), // ai, manual
  eventSource: text("event_source"), // URL or source of original event
  seoMetaTitle: text("seo_meta_title"),
  seoMetaDescription: text("seo_meta_description"),
  schemaMarkup: json("schema_markup").$type<any>(),
  faq: json("faq").$type<Array<{ question: string; answer: string }>>(),
  readTime: integer("read_time").default(5),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const adBlocks = pgTable("ad_blocks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  content: text("content").notNull(), // HTML content
  frequency: text("frequency").notNull().default("every"), // every, every-2, every-3
  position: text("position").notNull().default("between"), // between, start, middle, end
  isActive: boolean("is_active").notNull().default(true),
  impressions: integer("impressions").notNull().default(0),
  clicks: integer("clicks").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const settings = pgTable("settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cityName: text("city_name").default("Новосибирск"),
  adminPassword: text("admin_password"),
  articlesPerDay: integer("articles_per_day").notNull().default(4),
  publishStart: text("publish_start").default("09:00"),
  publishEnd: text("publish_end").default("18:00"),
  autoPublish: boolean("auto_publish").notNull().default(true),
  aiModel: text("ai_model").default("anthropic/claude-3.5-sonnet"),
  openRouterApiKey: text("openrouter_api_key"),
  articleLength: integer("article_length").default(800),
  useOfficialSites: boolean("use_official_sites").default(true),
  useSocialMedia: boolean("use_social_media").default(true),
  useEventCalendars: boolean("use_event_calendars").default(true),
  useNewsAggregators: boolean("use_news_aggregators").default(false),
  imageSource: text("image_source").default("lorem-picsum"), // lorem-picsum, unsplash, pexels, pixabay
  autoAddImages: boolean("auto_add_images").default(true),
  optimizeImages: boolean("optimize_images").default(true),
  enableSchemaOrg: boolean("enable_schema_org").default(true),
  enableOpenGraph: boolean("enable_open_graph").default(true),
  enableTwitterCards: boolean("enable_twitter_cards").default(true),
  enableIndexNow: boolean("enable_index_now").default(true),
  googleSearchConsoleKey: text("google_search_console_key"),
  bingWebmasterKey: text("bing_webmaster_key"),
  yandexWebmasterKey: text("yandex_webmaster_key"),
  allowGptBot: boolean("allow_gpt_bot").default(true),
  allowClaude: boolean("allow_claude").default(true),
  allowPerplexity: boolean("allow_perplexity").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const seoStats = pgTable("seo_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  totalArticles: integer("total_articles").default(0),
  googleIndexed: integer("google_indexed").default(0),
  yandexIndexed: integer("yandex_indexed").default(0),
  bingIndexed: integer("bing_indexed").default(0),
  avgIndexingTime: integer("avg_indexing_time").default(0), // in hours
  lastUpdated: timestamp("last_updated").defaultNow(),
});

export const insertArticleSchema = createInsertSchema(articles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  publishedAt: true,
});

export const insertAdBlockSchema = createInsertSchema(adBlocks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  impressions: true,
  clicks: true,
});

export const insertSettingsSchema = createInsertSchema(settings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Article = typeof articles.$inferSelect;
export type InsertArticle = z.infer<typeof insertArticleSchema>;
export type AdBlock = typeof adBlocks.$inferSelect;
export type InsertAdBlock = z.infer<typeof insertAdBlockSchema>;
export type Settings = typeof settings.$inferSelect;
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type SeoStats = typeof seoStats.$inferSelect;
