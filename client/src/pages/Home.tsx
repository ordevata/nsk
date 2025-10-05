import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import { Eye, Calendar, ArrowRight, Rss } from "lucide-react";
import devataLogo from "@assets/Logo_devata_White-01_1759572140959.png";
import ArticleCard from "@/components/ArticleCard";
import AdBlock from "@/components/AdBlock";
import { Button } from "@/components/ui/button";
import { Article, Settings, AdBlock as AdBlockType } from "@shared/schema";

const CATEGORIES = [
  { value: "", label: "Все категории" },
  { value: "культура", label: "Культура" },
  { value: "спорт", label: "Спорт" },
  { value: "бизнес", label: "Бизнес" },
  { value: "образование", label: "Образование" },
  { value: "развлечения", label: "Развлечения" },
  { value: "наука", label: "Наука" },
  { value: "искусство", label: "Искусство" },
  { value: "куда сходить", label: "Куда сходить" },
];

export default function Home() {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState("");
  const articlesPerPage = 8;

  const { data: articles, isLoading: articlesLoading } = useQuery<Article[]>({
    queryKey: ["/api/articles", { status: "published", category: selectedCategory || undefined, limit: 100 }],
  });

  const { data: settings } = useQuery<Settings>({
    queryKey: ["/api/settings"],
  });

  const { data: adBlocks } = useQuery<AdBlockType[]>({
    queryKey: ["/api/ad-blocks/active"],
  });

  const paginatedArticles = articles?.slice(
    (currentPage - 1) * articlesPerPage,
    currentPage * articlesPerPage
  );

  const totalPages = Math.ceil((articles?.length || 0) / articlesPerPage);

  const shouldShowAd = (index: number) => {
    if (!adBlocks || adBlocks.length === 0) return null;
    
    const adBlock = adBlocks.find((ad) => {
      if (ad.frequency === 'every') return (index + 1) % 1 === 0;
      if (ad.frequency === 'every-2') return (index + 1) % 2 === 0;
      if (ad.frequency === 'every-3') return (index + 1) % 3 === 0;
      return false;
    });

    return adBlock;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary to-secondary text-white py-5">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center">
            <h1 className="text-5xl font-bold mb-4" data-testid="heading-city">
              События {settings?.cityName || "Новосибирска"}
            </h1>
            <p className="text-xl opacity-90 mb-6">
              Актуальные новости, события и мероприятия города
            </p>
            <div className="flex items-center justify-center space-x-2 text-sm opacity-90">
              <span>Создано при поддержке Центра DEVATA</span>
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
                  className="h-32 ml-2"
                  data-testid="img-devata-logo"
                />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="mb-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
            <h2 className="text-3xl font-bold flex items-center mb-4 md:mb-0">
              <Calendar className="text-primary mr-3" />
              Последние события
            </h2>
            
            {/* Category Filter */}
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((category) => (
                <Button
                  key={category.value}
                  variant={selectedCategory === category.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setSelectedCategory(category.value);
                    setCurrentPage(1);
                  }}
                  data-testid={`category-filter-${category.value || 'all'}`}
                >
                  {category.label}
                </Button>
              ))}
            </div>
          </div>

          {articlesLoading ? (
            <div className="grid md:grid-cols-2 gap-8">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-card rounded-lg smooth-shadow-lg overflow-hidden">
                  <div className="w-full h-64 bg-muted animate-pulse" />
                  <div className="p-6 space-y-3">
                    <div className="h-4 bg-muted rounded animate-pulse" />
                    <div className="h-8 bg-muted rounded animate-pulse" />
                    <div className="h-16 bg-muted rounded animate-pulse" />
                    <div className="h-4 bg-muted rounded animate-pulse w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-8">
              {paginatedArticles?.map((article, index) => (
                <div key={article.id}>
                  <ArticleCard article={article} />
                  {shouldShowAd(index) && (
                    <div className="mt-8">
                      <AdBlock adBlock={shouldShowAd(index)!} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center space-x-2 mt-8">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                Назад
              </Button>
              
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNum = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </Button>
                );
              })}
              
              <Button
                variant="outline"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                Далее
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-12 mt-16">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h4 className="font-bold text-lg mb-4">О портале</h4>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Автоматически обновляемый портал событий Новосибирска с использованием ИИ-технологий
              </p>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">Категории</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/?category=culture" className="hover:text-primary transition-colors">Культура</Link></li>
                <li><Link href="/?category=tech" className="hover:text-primary transition-colors">Технологии</Link></li>
                <li><Link href="/?category=sport" className="hover:text-primary transition-colors">Спорт</Link></li>
                <li><Link href="/?category=business" className="hover:text-primary transition-colors">Бизнес</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">Подписки</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center">
                  <Rss className="h-4 w-4 mr-2" />
                  <a href="/feed.xml" className="hover:text-primary transition-colors">RSS Feed</a>
                </li>
                <li className="flex items-center">
                  <Calendar className="h-4 w-4 mr-2" />
                  <a href="/feed.json" className="hover:text-primary transition-colors">JSON Feed</a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">SEO & AI</h4>
              <div className="text-xs text-muted-foreground space-y-1">
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                  Schema.org разметка
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                  OpenGraph метатеги
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                  JSON-LD данные
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                  Оптимизация для AI
                </div>
              </div>
            </div>
          </div>
          <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
            <p>© 2024 События Новосибирска. Автоматически генерируется с помощью ИИ</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
