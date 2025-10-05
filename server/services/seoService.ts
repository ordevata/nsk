import { Article } from '@shared/schema';

export class SEOService {
  async generateSitemap(articles: Article[]): Promise<string> {
    const baseUrl = process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000';
    const now = new Date().toISOString();

    const urls = [
      `<url><loc>${baseUrl}</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
      ...articles.map(article => 
        `<url><loc>${baseUrl}/article/${article.slug}</loc><lastmod>${(article.updatedAt || article.createdAt || new Date()).toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
      )
    ];

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;
  }

  async generateRSSFeed(articles: Article[]): Promise<string> {
    const baseUrl = process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000';
    const now = new Date().toUTCString();

    const items = articles.slice(0, 20).map(article => `
    <item>
      <title><![CDATA[${article.title}]]></title>
      <description><![CDATA[${article.excerpt}]]></description>
      <link>${baseUrl}/article/${article.slug}</link>
      <guid>${baseUrl}/article/${article.slug}</guid>
      <pubDate>${article.publishedAt?.toUTCString() || (article.createdAt || new Date()).toUTCString()}</pubDate>
      <category>${article.category}</category>
    </item>`).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>События Новосибирска</title>
    <description>Актуальные события, новости и мероприятия Новосибирска</description>
    <link>${baseUrl}</link>
    <lastBuildDate>${now}</lastBuildDate>
    <language>ru</language>
    <managingEditor>noreply@events-nsk.ru (События Новосибирска)</managingEditor>
    <webMaster>noreply@events-nsk.ru (События Новосибирска)</webMaster>
    ${items}
  </channel>
</rss>`;
  }

  async generateJSONFeed(articles: Article[]): Promise<string> {
    const baseUrl = process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000';

    const items = articles.slice(0, 20).map(article => ({
      id: `${baseUrl}/article/${article.slug}`,
      url: `${baseUrl}/article/${article.slug}`,
      title: article.title,
      content_html: article.content,
      summary: article.excerpt,
      image: article.imageUrl,
      date_published: article.publishedAt?.toISOString() || (article.createdAt || new Date()).toISOString(),
      date_modified: (article.updatedAt || new Date()).toISOString(),
      tags: article.tags,
    }));

    return JSON.stringify({
      version: 'https://jsonfeed.org/version/1.1',
      title: 'События Новосибирска',
      home_page_url: baseUrl,
      feed_url: `${baseUrl}/feed.json`,
      description: 'Актуальные события, новости и мероприятия Новосибирска',
      language: 'ru',
      items,
    }, null, 2);
  }

  async notifySearchEngines(urls: string[]): Promise<void> {
    const baseUrl = process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000';

    // IndexNow API
    try {
      await this.notifyIndexNow(urls);
    } catch (error) {
      console.error('IndexNow notification failed:', error);
    }

    // Google Search Console (if configured)
    try {
      await this.notifyGoogle(urls);
    } catch (error) {
      console.error('Google notification failed:', error);
    }

    // Bing Webmaster Tools (if configured)
    try {
      await this.notifyBing(urls);
    } catch (error) {
      console.error('Bing notification failed:', error);
    }
  }

  private async notifyIndexNow(urls: string[]): Promise<void> {
    const baseUrl = process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000';
    const indexNowKey = process.env.INDEXNOW_KEY;

    if (!indexNowKey) {
      console.warn('IndexNow key not configured');
      return;
    }

    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        host: new URL(baseUrl).hostname,
        key: indexNowKey,
        keyLocation: `${baseUrl}/${indexNowKey}.txt`,
        urlList: urls,
      }),
    });

    if (!response.ok) {
      throw new Error(`IndexNow API error: ${response.status}`);
    }
  }

  private async notifyGoogle(urls: string[]): Promise<void> {
    const apiKey = process.env.GOOGLE_SEARCH_CONSOLE_KEY;
    
    if (!apiKey) {
      console.warn('Google Search Console API key not configured');
      return;
    }

    for (const url of urls) {
      try {
        const response = await fetch(`https://indexing.googleapis.com/v3/urlNotifications:publish?key=${apiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            url,
            type: 'URL_UPDATED',
          }),
        });

        if (!response.ok) {
          console.error(`Google indexing failed for ${url}: ${response.status}`);
        }
      } catch (error) {
        console.error(`Google notification error for ${url}:`, error);
      }
    }
  }

  private async notifyBing(urls: string[]): Promise<void> {
    const apiKey = process.env.BING_WEBMASTER_KEY;
    
    if (!apiKey) {
      console.warn('Bing Webmaster API key not configured');
      return;
    }

    const response = await fetch('https://ssl.bing.com/webmaster/api.svc/json/SubmitUrlbatch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        siteUrl: process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000',
        urlList: urls,
      }),
    });

    if (!response.ok) {
      throw new Error(`Bing API error: ${response.status}`);
    }
  }

  generateRobotsTxt(settings: any): string {
    const baseUrl = process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000';
    
    let robots = `User-agent: *
Disallow: /admin/
Disallow: /api/
Allow: /

# AI Crawlers
User-agent: GPTBot
${settings.allowGptBot ? 'Allow: /' : 'Disallow: /'}

User-agent: Claude-Web
${settings.allowClaude ? 'Allow: /' : 'Disallow: /'}

User-agent: PerplexityBot
${settings.allowPerplexity ? 'Allow: /' : 'Disallow: /'}

# Sitemap
Sitemap: ${baseUrl}/sitemap.xml
`;

    return robots;
  }

  generateMetaTags(article: Article): string {
    const baseUrl = process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000';
    const url = `${baseUrl}/article/${article.slug}`;

    return `
    <title>${article.seoMetaTitle || article.title}</title>
    <meta name="description" content="${article.seoMetaDescription || article.excerpt}">
    
    <!-- OpenGraph -->
    <meta property="og:title" content="${article.title}">
    <meta property="og:description" content="${article.excerpt}">
    <meta property="og:url" content="${url}">
    <meta property="og:type" content="article">
    ${article.imageUrl ? `<meta property="og:image" content="${article.imageUrl}">` : ''}
    <meta property="og:site_name" content="События Новосибирска">
    <meta property="article:published_time" content="${article.publishedAt?.toISOString() || (article.createdAt || new Date()).toISOString()}">
    <meta property="article:section" content="${article.category}">
    ${article.tags?.map(tag => `<meta property="article:tag" content="${tag}">`).join('\n    ') || ''}
    
    <!-- Twitter Cards -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${article.title}">
    <meta name="twitter:description" content="${article.excerpt}">
    ${article.imageUrl ? `<meta name="twitter:image" content="${article.imageUrl}">` : ''}
    
    <!-- Schema.org JSON-LD -->
    <script type="application/ld+json">
    ${JSON.stringify(article.schemaMarkup, null, 2)}
    </script>
    `;
  }
}
