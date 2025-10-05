import { IStorage } from '../storage';
import { Article } from '@shared/schema';

export interface LinkOpportunity {
  keyword: string;
  articleId: string;
  articleTitle: string;
  articleSlug: string;
}

export class InternalLinkingService {
  constructor(private storage: IStorage) {}

  async addInternalLinks(
    article: Article,
    maxLinksPerArticle: number = 5
  ): Promise<string> {
    const relatedArticles = await this.findRelatedArticles(article);
    
    if (relatedArticles.length === 0) {
      return article.content;
    }

    let modifiedContent = article.content;
    let linksAdded = 0;
    const linkedArticles = new Set<string>();

    for (const relatedArticle of relatedArticles) {
      if (linksAdded >= maxLinksPerArticle) break;
      if (linkedArticles.has(relatedArticle.id)) continue;

      if (this.isAlreadyLinked(modifiedContent, relatedArticle.slug)) continue;

      const keywords = this.getKeywords(relatedArticle.title);
      
      let linkAdded = false;
      for (const keyword of keywords) {
        if (linkAdded) break;
        
        if (!keyword || keyword.length < 3) continue;

        const escapedKeyword = this.escapeRegExp(keyword);
        const keywordRegex = new RegExp(`(^|[\\s.,!?;:])${escapedKeyword}($|[\\s.,!?;:])`, 'i');

        if (keywordRegex.test(modifiedContent)) {
          const firstMatch = modifiedContent.match(keywordRegex);
          if (firstMatch && !this.isInsideTag(modifiedContent, firstMatch.index!)) {
            const matchText = firstMatch[0];
            const before = firstMatch[1] || '';
            const after = firstMatch[2] || '';
            const actualKeyword = matchText.substring(before.length, matchText.length - after.length);
            
            modifiedContent = modifiedContent.replace(
              firstMatch[0],
              `${before}<a href="/article/${relatedArticle.slug}" class="internal-link text-primary hover:underline">${actualKeyword}</a>${after}`
            );
            
            linkedArticles.add(relatedArticle.id);
            linksAdded++;
            linkAdded = true;
          }
        }
      }
    }

    return modifiedContent;
  }

  private async findRelatedArticles(article: Article): Promise<Article[]> {
    const allArticles = await this.storage.getArticles({ status: 'published' });
    
    const relatedArticles = allArticles
      .filter(a => a.id !== article.id)
      .map(a => ({
        article: a,
        relevance: this.calculateRelevance(article, a)
      }))
      .filter(({ relevance }) => relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 10)
      .map(({ article }) => article);

    return relatedArticles;
  }

  private calculateRelevance(sourceArticle: Article, targetArticle: Article): number {
    let score = 0;

    if (sourceArticle.category === targetArticle.category) {
      score += 5;
    }

    const sourceTags = sourceArticle.tags || [];
    const targetTags = targetArticle.tags || [];
    const commonTags = sourceTags.filter(tag => targetTags.includes(tag));
    score += commonTags.length * 2;

    const sourceWords = this.getKeywords(sourceArticle.title + ' ' + sourceArticle.excerpt);
    const targetWords = this.getKeywords(targetArticle.title + ' ' + targetArticle.excerpt);
    const commonWords = sourceWords.filter(word => targetWords.includes(word));
    score += commonWords.length;

    return score;
  }

  private getKeywords(text: string): string[] {
    const stopWords = new Set([
      'и', 'в', 'на', 'с', 'по', 'для', 'из', 'к', 'о', 'от', 'до', 'про', 'при',
      'за', 'над', 'под', 'перед', 'через', 'между', 'это', 'этот', 'эта', 'эти',
      'который', 'которая', 'которые', 'его', 'её', 'их', 'как', 'что', 'или',
      'но', 'а', 'да', 'же', 'ли', 'бы', 'был', 'была', 'было', 'были'
    ]);

    return text
      .toLowerCase()
      .replace(/[^\u0400-\u04FFa-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3 && !stopWords.has(word));
  }

  private extractKeyword(title: string): string {
    const words = this.getKeywords(title);
    return words.length > 0 ? words[0] : title.split(' ')[0];
  }

  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private isAlreadyLinked(content: string, slug: string): boolean {
    return content.includes(`/article/${slug}`);
  }

  private isInsideTag(content: string, index: number): boolean {
    const before = content.substring(0, index);
    
    const lastOpenTag = before.lastIndexOf('<');
    const lastCloseTag = before.lastIndexOf('>');
    
    if (lastOpenTag > lastCloseTag) {
      return true;
    }
    
    const anchorPattern = /<a\b[^>]*>[\s\S]*?<\/a>/gi;
    const anchors = Array.from(content.matchAll(anchorPattern));
    
    for (const anchor of anchors) {
      const anchorStart = anchor.index!;
      const anchorEnd = anchorStart + anchor[0].length;
      
      if (index >= anchorStart && index < anchorEnd) {
        return true;
      }
    }
    
    return false;
  }

  async updateArticleWithLinks(articleId: string): Promise<Article | null> {
    const article = await this.storage.getArticle(articleId);
    
    if (!article) return null;

    const contentWithLinks = await this.addInternalLinks(article);
    
    if (contentWithLinks === article.content) {
      return article;
    }

    return await this.storage.updateArticle(articleId, {
      content: contentWithLinks
    });
  }

  async updateAllArticlesWithLinks(): Promise<number> {
    const articles = await this.storage.getArticles({ status: 'published' });
    let updatedCount = 0;

    for (const article of articles) {
      const updated = await this.updateArticleWithLinks(article.id);
      if (updated && updated.content !== article.content) {
        updatedCount++;
      }
    }

    return updatedCount;
  }
}
