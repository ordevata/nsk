import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Search, CheckCircle, RefreshCw, BarChart3, Globe, Brain, Code, TrendingUp, Zap, Link } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Settings, SeoStats } from "@shared/schema";

export default function AdminSEO() {
  const [isUpdatingLinks, setIsUpdatingLinks] = useState(false);
  const { toast } = useToast();

  const { data: settings } = useQuery<Settings>({
    queryKey: ["/api/settings"],
  });

  const { data: seoStats } = useQuery<SeoStats>({
    queryKey: ["/api/seo-stats"],
  });

  const updateLinksMutation = useMutation({
    mutationFn: async () => {
      setIsUpdatingLinks(true);
      const response = await apiRequest('POST', '/api/internal-links/update-all', {});
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Внутренние ссылки обновлены",
        description: `Обновлено ${data.updatedCount} статей`,
      });
      setIsUpdatingLinks(false);
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить внутренние ссылки",
        variant: "destructive",
      });
      setIsUpdatingLinks(false);
    },
  });

  const searchEngines = [
    {
      name: "Google Search Console",
      status: "connected",
      icon: "🔍",
      description: "Автоматическая индексация",
    },
    {
      name: "Яндекс.Вебмастер", 
      status: "connected",
      icon: "Я",
      description: "Автоматическая индексация",
    },
    {
      name: "Bing Webmaster Tools",
      status: "connected", 
      icon: "B",
      description: "Автоматическая индексация",
    },
    {
      name: "IndexNow API",
      status: "active",
      icon: <Zap className="h-4 w-4" />,
      description: "Мгновенная индексация",
    },
  ];

  const aiServices = [
    {
      name: "ChatGPT / GPT-4",
      description: "Разметка для индексации",
      enabled: settings?.allowGptBot,
      key: "allowGptBot",
    },
    {
      name: "Claude AI",
      description: "Разметка для индексации", 
      enabled: settings?.allowClaude,
      key: "allowClaude",
    },
    {
      name: "Perplexity AI",
      description: "Разметка для индексации",
      enabled: settings?.allowPerplexity,
      key: "allowPerplexity",
    },
  ];

  const seoFeatures = [
    { name: "Schema.org", status: "active" },
    { name: "Sitemap.xml", status: "active" },
    { name: "RSS Feed", status: "active" },
    { name: "Robots.txt", status: "active" },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
      case 'active':
        return <Badge className="bg-green-100 text-green-700">Активно</Badge>;
      case 'error':
        return <Badge variant="destructive">Ошибка</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const calculateIndexingProgress = (indexed: number, total: number) => {
    if (!total) return 0;
    return Math.round((indexed / total) * 100);
  };

  const CircularProgress = ({ percentage, size = 64 }: { percentage: number; size?: number }) => {
    const radius = (size - 12) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90" width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth="6"
            fill="none"
            className="text-muted"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth="6"
            fill="none"
            className="text-primary"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-xs font-bold">
          {percentage}%
        </div>
      </div>
    );
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">SEO & AI оптимизация</h1>
        <p className="text-muted-foreground">Настройки для поисковых систем и ИИ-сервисов</p>
      </div>
      
      {/* SEO Status Cards */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        {seoFeatures.map((feature) => (
          <Card key={feature.name}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <CheckCircle className="text-green-600" />
                {getStatusBadge(feature.status)}
              </div>
              <h3 className="font-bold mb-1">{feature.name}</h3>
              <p className="text-sm text-muted-foreground">
                {feature.name === 'Schema.org' && 'Структурированные данные'}
                {feature.name === 'Sitemap.xml' && 'Карта сайта'}
                {feature.name === 'RSS Feed' && 'Лента новостей'}
                {feature.name === 'Robots.txt' && 'Правила для ботов'}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Search Engine Integration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Search className="text-primary mr-2" />
              Интеграция с поисковиками
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {searchEngines.map((engine) => (
                <div key={engine.name} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center mr-3 text-lg">
                      {typeof engine.icon === 'string' ? engine.icon : engine.icon}
                    </div>
                    <div>
                      <p className="font-medium">{engine.name}</p>
                      <p className="text-sm text-muted-foreground">{engine.description}</p>
                    </div>
                  </div>
                  <span className="flex items-center text-green-600 text-sm font-medium">
                    <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
                    {engine.status === 'connected' ? 'Подключено' : 'Активно'}
                  </span>
                </div>
              ))}
            </div>
            
            <Button 
              variant="outline" 
              className="w-full mt-6"
              data-testid="button-refresh-integrations"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Обновить статус интеграций
            </Button>
          </CardContent>
        </Card>
        
        {/* AI Services */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Brain className="text-primary mr-2" />
              Оптимизация для ИИ-сервисов
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {aiServices.map((service) => (
                <div key={service.name} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center mr-3">
                      <span className="text-white font-bold text-sm">AI</span>
                    </div>
                    <div>
                      <p className="font-medium">{service.name}</p>
                      <p className="text-sm text-muted-foreground">{service.description}</p>
                    </div>
                  </div>
                  <Switch 
                    checked={service.enabled ?? false}
                    data-testid={`switch-${service.key}`}
                  />
                </div>
              ))}
              
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-teal-600 rounded-lg flex items-center justify-center mr-3">
                    <Globe className="text-white h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-medium">GPTBot Crawler</p>
                    <p className="text-sm text-muted-foreground">Разрешить индексацию</p>
                  </div>
                </div>
                <Switch 
                  checked={true}
                  data-testid="switch-gptbot"
                />
              </div>
            </div>
            
            <div className="mt-6 p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <div className="flex items-start">
                <CheckCircle className="text-primary mr-2 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium mb-1">Robots.txt оптимизирован</p>
                  <p className="text-xs text-muted-foreground">
                    Файл robots.txt настроен для всех ИИ-краулеров с соответствующими правилами доступа
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Meta Tags Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Code className="text-primary mr-2" />
              Предпросмотр метатегов
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-2">Schema.org (Article)</p>
                <div className="bg-muted/30 rounded p-3 font-mono text-xs overflow-x-auto">
                  <pre className="text-muted-foreground">
{`<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "Название статьи",
  "author": {"@type": "Organization"},
  "datePublished": "2024-01-15"
}
</script>`}
                  </pre>
                </div>
              </div>
              
              <div>
                <p className="text-sm font-medium mb-2">OpenGraph</p>
                <div className="bg-muted/30 rounded p-3 font-mono text-xs overflow-x-auto">
                  <pre className="text-muted-foreground">
{`<meta property="og:title" content="..." />
<meta property="og:description" content="..." />
<meta property="og:image" content="..." />`}
                  </pre>
                </div>
              </div>
            </div>
            
            <Button 
              className="w-full mt-6"
              data-testid="button-view-markup"
            >
              <Code className="mr-2 h-4 w-4" />
              Просмотреть полную разметку
            </Button>
          </CardContent>
        </Card>
        
        {/* Indexing Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="text-primary mr-2" />
              Статистика индексации
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div>
                  <p className="text-sm text-muted-foreground">Проиндексировано Google</p>
                  <p className="text-2xl font-bold mt-1" data-testid="text-google-indexed">
                    {seoStats?.googleIndexed || 0} / {seoStats?.totalArticles || 0}
                  </p>
                </div>
                <CircularProgress 
                  percentage={calculateIndexingProgress(seoStats?.googleIndexed || 0, seoStats?.totalArticles || 1)} 
                />
              </div>
              
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div>
                  <p className="text-sm text-muted-foreground">Проиндексировано Яндекс</p>
                  <p className="text-2xl font-bold mt-1" data-testid="text-yandex-indexed">
                    {seoStats?.yandexIndexed || 0} / {seoStats?.totalArticles || 0}
                  </p>
                </div>
                <CircularProgress 
                  percentage={calculateIndexingProgress(seoStats?.yandexIndexed || 0, seoStats?.totalArticles || 1)} 
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Среднее время индексации</p>
                  <p className="text-2xl font-bold mt-1" data-testid="text-avg-indexing-time">
                    {seoStats?.avgIndexingTime || 0} часов
                  </p>
                </div>
                <TrendingUp className="text-4xl text-accent" />
              </div>
            </div>
            
            <Button 
              variant="outline" 
              className="w-full mt-6"
              data-testid="button-refresh-stats"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Обновить статистику
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Internal Linking Section */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Link className="text-primary mr-2" />
            Внутренняя перелинковка
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-muted-foreground">
              Автоматически добавляйте ссылки на связанные статьи для улучшения SEO и навигации пользователей. 
              Система анализирует контент и находит релевантные статьи для перелинковки.
            </p>
            
            <div className="grid md:grid-cols-3 gap-4 p-4 bg-muted/30 rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Алгоритм</p>
                <p className="font-medium">Семантический анализ</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Макс. ссылок на статью</p>
                <p className="font-medium">5 внутренних ссылок</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Релевантность</p>
                <p className="font-medium">По категориям и тегам</p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Как работает:</h4>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>Анализ содержимого всех опубликованных статей</li>
                <li>Поиск ключевых слов и совпадений с другими статьями</li>
                <li>Автоматическая вставка ссылок в контент</li>
                <li>Приоритет статьям из той же категории</li>
              </ul>
            </div>

            <Button 
              className="w-full"
              onClick={() => updateLinksMutation.mutate()}
              disabled={isUpdatingLinks}
              data-testid="button-update-internal-links"
            >
              {isUpdatingLinks ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Обновление...
                </>
              ) : (
                <>
                  <Link className="mr-2 h-4 w-4" />
                  Обновить внутренние ссылки
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
