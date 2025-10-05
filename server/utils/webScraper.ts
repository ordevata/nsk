import * as cheerio from 'cheerio';

export interface ScrapedContent {
  title: string;
  description: string;
  content: string;
  date?: string;
  location?: string;
}

export class WebScraper {
  async scrapeUrl(url: string): Promise<ScrapedContent | null> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NovosibirskEventsBot/1.0)',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      // Remove unwanted elements
      $('script, style, nav, footer, aside, .ads, .advertisement').remove();

      // Extract content using common selectors
      const title = this.extractBestText($, [
        'h1',
        '.entry-title',
        '.post-title',
        '.article-title',
        '.title'
      ]);

      const description = this.extractBestText($, [
        '.excerpt',
        '.description',
        '.summary',
        'meta[name="description"]',
        'meta[property="og:description"]'
      ]);

      const content = this.extractBestText($, [
        '.entry-content',
        '.post-content',
        '.article-content',
        '.content',
        'main',
        'article'
      ]);

      const date = this.extractBestText($, [
        '.date',
        '.published',
        'time',
        '[datetime]',
        'meta[property="article:published_time"]'
      ]);

      const location = this.extractBestText($, [
        '.location',
        '.venue',
        '.address',
        '.place'
      ]);

      if (!title || !content) {
        return null;
      }

      return {
        title: title.trim(),
        description: description?.trim() || '',
        content: content.trim(),
        date: date?.trim(),
        location: location?.trim(),
      };

    } catch (error) {
      console.error(`Failed to scrape ${url}:`, error);
      return null;
    }
  }

  private extractBestText($: cheerio.CheerioAPI, selectors: string[]): string {
    for (const selector of selectors) {
      const element = $(selector).first();
      if (element.length > 0) {
        if (selector.startsWith('meta[')) {
          return element.attr('content') || '';
        }
        const text = element.text().trim();
        if (text.length > 0) {
          return text;
        }
      }
    }
    return '';
  }

  async extractEventUrls(baseUrl: string): Promise<string[]> {
    try {
      const response = await fetch(baseUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NovosibirskEventsBot/1.0)',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      const urls: string[] = [];
      
      // Look for event links
      $('a').each((_, element) => {
        const href = $(element).attr('href');
        const text = $(element).text().toLowerCase();
        
        if (href && this.isEventUrl(href, text)) {
          const fullUrl = this.resolveUrl(baseUrl, href);
          if (fullUrl && !urls.includes(fullUrl)) {
            urls.push(fullUrl);
          }
        }
      });

      return urls.slice(0, 20); // Limit to prevent overwhelming

    } catch (error) {
      console.error(`Failed to extract URLs from ${baseUrl}:`, error);
      return [];
    }
  }

  private isEventUrl(href: string, linkText: string): boolean {
    const eventKeywords = [
      'событие', 'мероприятие', 'концерт', 'выставка', 'спектакль',
      'конференция', 'семинар', 'фестиваль', 'турнир', 'матч'
    ];

    const urlKeywords = ['event', 'afisha', 'calendar'];
    
    return eventKeywords.some(keyword => linkText.includes(keyword)) ||
           urlKeywords.some(keyword => href.includes(keyword));
  }

  private resolveUrl(baseUrl: string, href: string): string | null {
    try {
      const base = new URL(baseUrl);
      const resolved = new URL(href, base);
      return resolved.toString();
    } catch {
      return null;
    }
  }
}
