import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage.js";
import { scheduler } from "./services/schedulerService.js";
import { SEOService } from "./services/seoService.js";
import { InternalLinkingService } from "./services/internalLinking.js";
import { insertArticleSchema, insertAdBlockSchema, insertSettingsSchema } from "@shared/schema.js";
import bcrypt from "bcryptjs";
import session from "express-session";

declare module 'express-session' {
  interface SessionData {
    isAdmin: boolean;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  const seoService = new SEOService();
  const linkingService = new InternalLinkingService(storage);

  // Ensure secure cookies work correctly behind reverse proxies (e.g. Replit)
  // Otherwise express-session will not set the cookie when `cookie.secure` is true
  const trustProxyConfig = process.env.TRUST_PROXY;
  if (trustProxyConfig) {
    if (trustProxyConfig === "true") {
      app.set("trust proxy", true);
    } else if (trustProxyConfig === "false") {
      app.set("trust proxy", false);
    } else if (!Number.isNaN(Number.parseInt(trustProxyConfig, 10))) {
      app.set("trust proxy", Number.parseInt(trustProxyConfig, 10));
    } else {
      app.set("trust proxy", trustProxyConfig);
    }
  } else {
    app.set("trust proxy", true);
  }

  // Session middleware
  app.use(session({
    proxy: true,
    secret: process.env.SESSION_SECRET || 'devata-center-secret-key-2025',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    }
  }));

  // Auth middleware - protects admin routes
  const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    if (req.session.isAdmin) {
      return next();
    }
    
    // Allow access if password is not set
    const settings = await storage.getSettings();
    if (!settings.adminPassword) {
      return next();
    }
    
    res.status(401).json({ message: "Unauthorized" });
  };

  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { password } = req.body;
      const settings = await storage.getSettings();
      
      // If no password is set, allow access
      if (!settings.adminPassword) {
        req.session.isAdmin = true;
        return res.json({ success: true, needsPasswordSetup: true });
      }
      
      // Verify password
      const isValid = await bcrypt.compare(password, settings.adminPassword);
      if (!isValid) {
        return res.status(401).json({ success: false, message: "Неверный пароль" });
      }
      
      req.session.isAdmin = true;
      res.json({ success: true, needsPasswordSetup: false });
    } catch (error) {
      res.status(500).json({ success: false, message: "Ошибка авторизации" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ success: false });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/check", async (req, res) => {
    const settings = await storage.getSettings();
    res.json({ 
      isAuthenticated: req.session.isAdmin || false,
      needsPasswordSetup: !settings.adminPassword
    });
  });

  // Start the scheduler
  scheduler.start();

  // Articles API
  app.get("/api/articles", async (req, res) => {
    try {
      const { status, category, limit, offset } = req.query;
      const articles = await storage.getArticles({
        status: status as string,
        category: category as string,
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
      });
      res.json(articles);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch articles" });
    }
  });

  app.get("/api/articles/:id", async (req, res) => {
    try {
      const article = await storage.getArticle(req.params.id);
      if (!article) {
        return res.status(404).json({ message: "Article not found" });
      }
      
      // Increment views
      await storage.incrementArticleViews(req.params.id);
      
      res.json(article);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch article" });
    }
  });

  app.get("/api/articles/slug/:slug", async (req, res) => {
    try {
      const article = await storage.getArticleBySlug(req.params.slug);
      if (!article) {
        return res.status(404).json({ message: "Article not found" });
      }
      
      // Increment views
      await storage.incrementArticleViews(article.id);
      
      res.json(article);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch article" });
    }
  });

  app.post("/api/articles", requireAuth, async (req, res) => {
    try {
      const validatedData = insertArticleSchema.parse(req.body);
      const article = await storage.createArticle(validatedData);
      res.status(201).json(article);
    } catch (error) {
      res.status(400).json({ message: "Invalid article data", error });
    }
  });

  app.put("/api/articles/:id", requireAuth, async (req, res) => {
    try {
      const article = await storage.updateArticle(req.params.id, req.body);
      res.json(article);
    } catch (error) {
      res.status(500).json({ message: "Failed to update article" });
    }
  });

  app.patch("/api/articles/:id", requireAuth, async (req, res) => {
    try {
      const article = await storage.updateArticle(req.params.id, req.body);
      res.json(article);
    } catch (error) {
      res.status(500).json({ message: "Failed to update article" });
    }
  });

  app.delete("/api/articles/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteArticle(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete article" });
    }
  });

  // Ad Blocks API
  app.get("/api/ad-blocks", async (req, res) => {
    try {
      const adBlocks = await storage.getAdBlocks();
      res.json(adBlocks);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch ad blocks" });
    }
  });

  app.get("/api/ad-blocks/active", async (req, res) => {
    try {
      const adBlocks = await storage.getActiveAdBlocks();
      res.json(adBlocks);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch active ad blocks" });
    }
  });

  app.post("/api/ad-blocks", requireAuth, async (req, res) => {
    try {
      const validatedData = insertAdBlockSchema.parse(req.body);
      const adBlock = await storage.createAdBlock(validatedData);
      res.status(201).json(adBlock);
    } catch (error) {
      res.status(400).json({ message: "Invalid ad block data", error });
    }
  });

  app.put("/api/ad-blocks/:id", requireAuth, async (req, res) => {
    try {
      const adBlock = await storage.updateAdBlock(req.params.id, req.body);
      res.json(adBlock);
    } catch (error) {
      res.status(500).json({ message: "Failed to update ad block" });
    }
  });

  app.delete("/api/ad-blocks/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteAdBlock(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete ad block" });
    }
  });

  // Track ad interactions
  app.post("/api/ad-blocks/:id/impression", async (req, res) => {
    try {
      await storage.incrementAdImpressions(req.params.id);
      res.status(200).json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to track impression" });
    }
  });

  app.post("/api/ad-blocks/:id/click", async (req, res) => {
    try {
      await storage.incrementAdClicks(req.params.id);
      res.status(200).json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to track click" });
    }
  });

  // Settings API
  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await storage.getSettings();
      // Remove sensitive data
      const publicSettings = { ...settings };
      delete (publicSettings as any).adminPassword;
      delete (publicSettings as any).openRouterApiKey;
      delete (publicSettings as any).googleSearchConsoleKey;
      delete (publicSettings as any).bingWebmasterKey;
      delete (publicSettings as any).yandexWebmasterKey;
      res.json(publicSettings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.put("/api/settings", async (req, res) => {
    try {
      // Check authentication - allow if authenticated OR password not set
      const settings = await storage.getSettings();
      if (!req.session.isAdmin && settings.adminPassword) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const updates = { ...req.body };
      
      // Hash password if it's being updated
      if (updates.adminPassword && updates.adminPassword.trim() !== '') {
        updates.adminPassword = await bcrypt.hash(updates.adminPassword, 10);
      } else {
        // If empty string or not provided, don't change the password
        delete updates.adminPassword;
      }
      
      const updatedSettings = await storage.updateSettings(updates);
      res.json(updatedSettings);
    } catch (error) {
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  // SEO Stats API
  app.get("/api/seo-stats", async (req, res) => {
    try {
      const stats = await storage.getSeoStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch SEO stats" });
    }
  });

  // Manual article generation
  app.post("/api/generate-article", requireAuth, async (req, res) => {
    try {
      await scheduler.generateArticleNow();
      res.json({ message: "Article generation started" });
    } catch (error) {
      res.status(500).json({ message: "Failed to generate article", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // SEO Endpoints
  app.get("/sitemap.xml", async (req, res) => {
    try {
      const articles = await storage.getArticles({ status: 'published' });
      const sitemap = await seoService.generateSitemap(articles);
      res.set('Content-Type', 'application/xml');
      res.send(sitemap);
    } catch (error) {
      res.status(500).send('Failed to generate sitemap');
    }
  });

  app.get("/feed.xml", async (req, res) => {
    try {
      const articles = await storage.getArticles({ status: 'published' });
      const rss = await seoService.generateRSSFeed(articles);
      res.set('Content-Type', 'application/xml');
      res.send(rss);
    } catch (error) {
      res.status(500).send('Failed to generate RSS feed');
    }
  });

  app.get("/feed.json", async (req, res) => {
    try {
      const articles = await storage.getArticles({ status: 'published' });
      const jsonFeed = await seoService.generateJSONFeed(articles);
      res.set('Content-Type', 'application/json');
      res.send(jsonFeed);
    } catch (error) {
      res.status(500).send('Failed to generate JSON feed');
    }
  });

  app.get("/robots.txt", async (req, res) => {
    try {
      const settings = await storage.getSettings();
      const robots = seoService.generateRobotsTxt(settings);
      res.set('Content-Type', 'text/plain');
      res.send(robots);
    } catch (error) {
      res.status(500).send('Failed to generate robots.txt');
    }
  });

  // Internal Linking API
  app.post("/api/articles/:id/internal-links", async (req, res) => {
    try {
      const updatedArticle = await linkingService.updateArticleWithLinks(req.params.id);
      if (!updatedArticle) {
        return res.status(404).json({ message: "Article not found" });
      }
      res.json(updatedArticle);
    } catch (error) {
      res.status(500).json({ message: "Failed to update article with internal links" });
    }
  });

  app.post("/api/internal-links/update-all", async (req, res) => {
    try {
      const updatedCount = await linkingService.updateAllArticlesWithLinks();
      res.json({ 
        message: `Updated ${updatedCount} articles with internal links`,
        updatedCount
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to update articles with internal links" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
