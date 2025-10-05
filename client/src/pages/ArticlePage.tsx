import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useEffect } from "react";
import { Calendar, Clock, Eye, ChevronRight, Heart, Bookmark, Share2, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import AdBlock from "@/components/AdBlock";
import { Article, AdBlock as AdBlockType } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { ru } from "date-fns/locale";
import devataLogo from "@assets/Logo_devata_White-01_1759572140959.png";

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();

  const { data: article, isLoading } = useQuery<Article>({
    queryKey: [`/api/articles/slug/${slug}`],
    enabled: !!slug,
  });

  const { data: relatedArticles } = useQuery<Article[]>({
    queryKey: ["/api/articles", { limit: 3, category: article?.category }],
    enabled: !!article,
  });

  const { data: adBlocks } = useQuery<AdBlockType[]>({
    queryKey: ["/api/ad-blocks/active"],
  });

  const inlineAd = adBlocks?.find((ad) => ad.position === "middle");

  useEffect(() => {
    if (article) {
      // Update page title and meta tags
      document.title = article.seoMetaTitle || article.title;
      
      const baseUrl = window.location.origin;
      const articleUrl = `${baseUrl}/article/${article.slug}`;
      
      // Track created meta tags and original values for cleanup
      const createdMetaTags: HTMLMetaElement[] = [];
      const originalMetaValues: Map<HTMLMetaElement, string> = new Map();
      
      // Update meta description
      let metaDesc = document.querySelector('meta[name="description"]') as HTMLMetaElement;
      if (metaDesc) {
        originalMetaValues.set(metaDesc, metaDesc.getAttribute('content') || '');
        metaDesc.setAttribute('content', article.seoMetaDescription || article.excerpt);
      } else {
        metaDesc = document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        metaDesc.setAttribute('content', article.seoMetaDescription || article.excerpt);
        document.head.appendChild(metaDesc);
        createdMetaTags.push(metaDesc);
      }

      // Open Graph tags
      const ogTags: Record<string, string> = {
        'og:title': article.seoMetaTitle || article.title,
        'og:description': article.seoMetaDescription || article.excerpt,
        'og:url': articleUrl,
        'og:type': 'article',
        'og:site_name': 'События Новосибирска',
        'og:locale': 'ru_RU',
      };

      if (article.imageUrl) {
        ogTags['og:image'] = article.imageUrl;
        ogTags['og:image:alt'] = article.imageAlt || article.title;
      }

      Object.entries(ogTags).forEach(([property, content]) => {
        let meta = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
        if (meta) {
          // Save original value before overwriting
          originalMetaValues.set(meta, meta.getAttribute('content') || '');
          meta.setAttribute('content', content);
        } else {
          meta = document.createElement('meta');
          meta.setAttribute('property', property);
          meta.setAttribute('content', content);
          document.head.appendChild(meta);
          createdMetaTags.push(meta);
        }
      });

      // Twitter Card tags
      const twitterTags: Record<string, string> = {
        'twitter:card': 'summary_large_image',
        'twitter:title': article.seoMetaTitle || article.title,
        'twitter:description': article.seoMetaDescription || article.excerpt,
      };

      if (article.imageUrl) {
        twitterTags['twitter:image'] = article.imageUrl;
        twitterTags['twitter:image:alt'] = article.imageAlt || article.title;
      }

      Object.entries(twitterTags).forEach(([name, content]) => {
        let meta = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement;
        if (meta) {
          // Save original value before overwriting
          originalMetaValues.set(meta, meta.getAttribute('content') || '');
          meta.setAttribute('content', content);
        } else {
          meta = document.createElement('meta');
          meta.setAttribute('name', name);
          meta.setAttribute('content', content);
          document.head.appendChild(meta);
          createdMetaTags.push(meta);
        }
      });

      // Add JSON-LD schema
      let script: HTMLScriptElement | null = null;
      if (article.schemaMarkup) {
        script = document.createElement('script');
        script.type = 'application/ld+json';
        script.text = JSON.stringify(article.schemaMarkup);
        document.head.appendChild(script);
      }
        
      // Cleanup function
      return () => {
        // Remove JSON-LD schema
        if (script && document.head.contains(script)) {
          document.head.removeChild(script);
        }
        
        // Restore original values of modified meta tags
        originalMetaValues.forEach((originalValue, meta) => {
          if (document.head.contains(meta)) {
            if (originalValue) {
              meta.setAttribute('content', originalValue);
            } else {
              document.head.removeChild(meta);
            }
          }
        });
        
        // Remove only the meta tags we created
        createdMetaTags.forEach(meta => {
          if (document.head.contains(meta)) {
            document.head.removeChild(meta);
          }
        });
      };
    }
  }, [article]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-gradient-to-br from-primary/5 to-secondary/5 py-8 border-b border-border">
          <div className="container mx-auto px-4 max-w-4xl">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-muted rounded w-1/3" />
              <div className="h-12 bg-muted rounded" />
              <div className="h-6 bg-muted rounded w-2/3" />
            </div>
          </div>
        </div>
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <div className="animate-pulse space-y-6">
            <div className="h-64 bg-muted rounded-lg" />
            <div className="space-y-3">
              <div className="h-4 bg-muted rounded" />
              <div className="h-4 bg-muted rounded" />
              <div className="h-4 bg-muted rounded w-3/4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Статья не найдена</h1>
          <Link href="/">
            <Button>Вернуться на главную</Button>
          </Link>
        </div>
      </div>
    );
  }

  const categoryColors: { [key: string]: string } = {
    'Культура': 'bg-primary/10 text-primary',
    'Технологии': 'bg-secondary/10 text-secondary',
    'Спорт': 'bg-destructive/10 text-destructive',
    'Бизнес': 'bg-accent/10 text-accent',
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Article Header */}
      <div className="bg-gradient-to-br from-primary/5 to-secondary/5 py-8 border-b border-border">
        <div className="container mx-auto px-4 max-w-4xl">
          <nav className="text-sm text-muted-foreground mb-6 flex items-center justify-between">
            <div className="flex items-center">
              <Link href="/" className="hover:text-primary transition-colors">Главная</Link>
              <ChevronRight className="h-4 w-4 mx-2" />
              <span className="text-foreground">Статья</span>
            </div>
            <a 
              href="https://devata.ru" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center hover:opacity-80 transition-opacity"
              data-testid="link-devata"
            >
              <img 
                src={devataLogo} 
                alt="Центр DEVATA" 
                className="h-32"
                data-testid="img-devata-logo"
              />
            </a>
          </nav>
          
          <div className="flex items-center text-sm text-muted-foreground mb-4 flex-wrap gap-4">
            <span className="flex items-center">
              <Calendar className="h-4 w-4 mr-1" />
              {article.publishedAt && typeof article.publishedAt === 'string' ? 
                formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true, locale: ru }) :
                (article.createdAt && typeof article.createdAt === 'string' ? formatDistanceToNow(new Date(article.createdAt), { addSuffix: true, locale: ru }) : '')
              }
            </span>
            <span className="flex items-center">
              <Clock className="h-4 w-4 mr-1" />
              {article.readTime} мин чтения
            </span>
            <span className={`px-2 py-1 rounded text-xs font-medium ${categoryColors[article.category] || 'bg-muted text-muted-foreground'}`}>
              {article.category}
            </span>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{article.title}</h1>
          
          <p className="text-xl text-muted-foreground leading-relaxed">
            {article.excerpt}
          </p>
        </div>
      </div>

      {/* Article Content */}
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <article className="article-content">
          {/* Featured Image */}
          {article.imageUrl && (
            <img 
              src={article.imageUrl}
              alt={article.imageAlt || article.title}
              className="w-full rounded-lg smooth-shadow-lg mb-8"
              loading="lazy"
            />
          )}
          
          {/* Article Body */}
          <div 
            className="prose prose-lg max-w-none prose-headings:font-bold prose-headings:text-foreground prose-p:text-foreground prose-p:leading-relaxed prose-a:text-primary prose-strong:text-foreground"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />
          
          {/* Inline Ad */}
          {inlineAd && (
            <div className="my-10">
              <AdBlock adBlock={inlineAd} />
            </div>
          )}

          {/* FAQ Section */}
          {article.faq && article.faq.length > 0 && (
            <div className="mt-12 bg-gradient-to-br from-primary/5 to-secondary/5 rounded-lg p-8 border border-border">
              <h2 className="text-2xl font-bold mb-6">Часто задаваемые вопросы</h2>
              <div className="space-y-6">
                {article.faq.map((item, index) => (
                  <div key={index} className="bg-background/50 rounded-lg p-6">
                    <h3 className="text-lg font-semibold mb-3 text-primary">{item.question}</h3>
                    <p className="text-foreground leading-relaxed">{item.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Article Footer */}
          <div className="mt-12 pt-8 border-t border-border">
            <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
              <div className="flex items-center space-x-4">
                <Button variant="outline" size="sm" className="flex items-center space-x-1">
                  <Heart className="h-4 w-4" />
                  <span>{article.likes}</span>
                </Button>
                <Button variant="outline" size="sm" className="flex items-center space-x-1">
                  <Bookmark className="h-4 w-4" />
                  <span>Сохранить</span>
                </Button>
                <Button variant="outline" size="sm" className="flex items-center space-x-1">
                  <Share2 className="h-4 w-4" />
                  <span>Поделиться</span>
                </Button>
              </div>
              <div className="flex items-center text-muted-foreground text-sm">
                <Eye className="h-4 w-4 mr-1" />
                <span>{article.views.toLocaleString()} просмотров</span>
              </div>
            </div>
            
            {/* Tags */}
            {article.tags && article.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 items-center">
                <Tag className="h-4 w-4 text-muted-foreground" />
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/?tag=${encodeURIComponent(tag)}`}
                    className="text-xs bg-muted text-muted-foreground px-3 py-1 rounded-full hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            )}
          </div>
          
          {/* Related Articles */}
          {relatedArticles && relatedArticles.length > 0 && (
            <div className="mt-12 pt-8 border-t border-border">
              <h3 className="text-2xl font-bold mb-6">Похожие статьи</h3>
              <div className="grid md:grid-cols-3 gap-6">
                {relatedArticles.filter(related => related.id !== article.id).slice(0, 3).map((relatedArticle) => (
                  <article key={relatedArticle.id} className="bg-card rounded-lg smooth-shadow overflow-hidden hover:shadow-lg transition-shadow">
                    {relatedArticle.imageUrl && (
                      <img 
                        src={relatedArticle.imageUrl}
                        alt={relatedArticle.imageAlt || relatedArticle.title}
                        className="w-full h-40 object-cover"
                        loading="lazy"
                      />
                    )}
                    <div className="p-4">
                      <h4 className="font-bold mb-2 hover:text-primary transition-colors">
                        <Link href={`/article/${relatedArticle.slug}`}>
                          {relatedArticle.title}
                        </Link>
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {relatedArticle.publishedAt && typeof relatedArticle.publishedAt === 'string' ? 
                          formatDistanceToNow(new Date(relatedArticle.publishedAt), { addSuffix: true, locale: ru }) :
                          (relatedArticle.createdAt && typeof relatedArticle.createdAt === 'string' ? formatDistanceToNow(new Date(relatedArticle.createdAt), { addSuffix: true, locale: ru }) : '')
                        }
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
