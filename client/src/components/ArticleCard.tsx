import { Link } from "wouter";
import { Calendar, Eye, ArrowRight } from "lucide-react";
import { Article } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { ru } from "date-fns/locale";

interface ArticleCardProps {
  article: Article;
}

export default function ArticleCard({ article }: ArticleCardProps) {
  const categoryColors: { [key: string]: string } = {
    'Культура': 'bg-primary/10 text-primary',
    'Технологии': 'bg-secondary/10 text-secondary',
    'Спорт': 'bg-destructive/10 text-destructive',
    'Бизнес': 'bg-accent/10 text-accent',
  };

  return (
    <article className="bg-card rounded-lg smooth-shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
      {article.imageUrl && (
        <img 
          src={article.imageUrl}
          alt={article.imageAlt || article.title}
          className="w-full h-64 object-cover"
          loading="lazy"
        />
      )}
      
      <div className="p-6">
        <div className="flex items-center text-sm text-muted-foreground mb-3">
          <Calendar className="h-4 w-4 mr-1" />
          <time dateTime={article.publishedAt || article.createdAt || ''}>
            {article.publishedAt && typeof article.publishedAt === 'string' ? 
              formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true, locale: ru }) :
              (article.createdAt && typeof article.createdAt === 'string' ? formatDistanceToNow(new Date(article.createdAt), { addSuffix: true, locale: ru }) : '')
            }
          </time>
          <span className="mx-2">•</span>
          <span className={`px-2 py-1 rounded text-xs font-medium ${categoryColors[article.category] || 'bg-muted text-muted-foreground'}`}>
            {article.category}
          </span>
        </div>
        
        <h3 className="text-2xl font-bold mb-3 text-foreground hover:text-primary transition-colors">
          <Link href={`/article/${article.slug}`}>
            {article.title}
          </Link>
        </h3>
        
        <p className="text-muted-foreground mb-4 leading-relaxed">
          {article.excerpt}
        </p>
        
        <div className="flex items-center justify-between">
          <Link href={`/article/${article.slug}`}>
            <div className="text-primary font-medium flex items-center hover:underline cursor-pointer">
              Читать полностью
              <ArrowRight className="h-4 w-4 ml-1" />
            </div>
          </Link>
          <div className="flex items-center text-muted-foreground text-sm">
            <Eye className="h-4 w-4 mr-1" />
            <span>{article.views.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
