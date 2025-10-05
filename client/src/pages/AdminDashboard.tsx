import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, Eye, Zap, Megaphone, CheckCircle, Play, TrendingUp, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Article, Settings, SeoStats, AdBlock } from "@shared/schema";

export default function AdminDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: articles } = useQuery<Article[]>({
    queryKey: ["/api/articles"],
  });

  const { data: settings } = useQuery<Settings>({
    queryKey: ["/api/settings"],
  });

  const { data: seoStats } = useQuery<SeoStats>({
    queryKey: ["/api/seo-stats"],
  });

  const { data: adBlocks } = useQuery<AdBlock[]>({
    queryKey: ["/api/ad-blocks"],
  });

  const generateArticleMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/generate-article', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Генерация статьи запущена",
        description: "Система начала поиск событий и генерацию статьи",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/articles"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка генерации",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const totalArticles = articles?.length || 0;
  const publishedArticles = articles?.filter(a => a.status === 'published').length || 0;
  const totalViews = articles?.reduce((sum, article) => sum + article.views, 0) || 0;
  const activeAds = adBlocks?.filter((ad) => ad.isActive).length || 0;

  // Get today's published articles
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todaysArticles = articles?.filter(article => {
    const dateStr = article.publishedAt || article.createdAt;
    if (!dateStr || typeof dateStr !== 'string') return false;
    const publishDate = new Date(dateStr);
    return publishDate >= today && article.status === 'published';
  }).length || 0;

  const recentActivity = [
    {
      icon: CheckCircle,
      iconColor: "text-green-600",
      title: "Опубликована статья",
      description: articles?.[0]?.title || "Нет статей",
      time: articles?.[0]?.createdAt && typeof articles[0].createdAt === 'string' ? new Date(articles[0].createdAt).toLocaleTimeString('ru-RU') : "",
    },
    {
      icon: Zap,
      iconColor: "text-blue-600", 
      title: "ИИ нашел новые события",
      description: "Обнаружено 3 новых мероприятия",
      time: new Date(Date.now() - 4 * 60 * 60 * 1000).toLocaleTimeString('ru-RU'),
    },
    {
      icon: Megaphone,
      iconColor: "text-purple-600",
      title: "Обновлен рекламный блок",
      description: "Рекламный блок #1",
      time: new Date(Date.now() - 24 * 60 * 60 * 1000).toLocaleTimeString('ru-RU'),
    },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Главная панель</h1>
        <p className="text-muted-foreground">Обзор активности и ключевых метрик</p>
      </div>
      
      {/* Statistics Cards */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <Card className="stat-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Всего статей</CardTitle>
            <FileText className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalArticles}</div>
            <p className="text-xs text-muted-foreground">
              {publishedArticles} опубликовано
            </p>
          </CardContent>
        </Card>
        
        <Card className="stat-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Просмотров</CardTitle>
            <Eye className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalViews.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              За все время
            </p>
          </CardContent>
        </Card>
        
        <Card className="stat-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Опубликовано сегодня</CardTitle>
            <Clock className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todaysArticles}</div>
            <p className="text-xs text-muted-foreground">
              из {settings?.articlesPerDay || 4} запланированных
            </p>
          </CardContent>
        </Card>
        
        <Card className="stat-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Рекламных блоков</CardTitle>
            <Megaphone className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeAds}</div>
            <p className="text-xs text-muted-foreground">
              Активных
            </p>
          </CardContent>
        </Card>
      </div>
      
      {/* Recent Activity & Quick Actions */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="text-primary mr-2" />
              Недавняя активность
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity, index) => {
                const Icon = activity.icon;
                return (
                  <div key={index} className="flex items-start">
                    <div className={`w-8 h-8 bg-muted rounded-full flex items-center justify-center mr-3 flex-shrink-0`}>
                      <Icon className={`text-sm ${activity.iconColor}`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{activity.title}</p>
                      <p className="text-sm text-muted-foreground">{activity.description}</p>
                      <p className="text-xs text-muted-foreground">{activity.time}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
        
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Zap className="text-primary mr-2" />
              Быстрые действия
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Button 
                className="w-full justify-between"
                onClick={() => generateArticleMutation.mutate()}
                disabled={generateArticleMutation.isPending}
              >
                <span className="flex items-center">
                  <Play className="mr-2 h-4 w-4" />
                  {generateArticleMutation.isPending ? "Генерирую..." : "Сгенерировать статью"}
                </span>
              </Button>
              
              <Button variant="secondary" className="w-full justify-between">
                <span className="flex items-center">
                  <Megaphone className="mr-2 h-4 w-4" />
                  Добавить рекламу
                </span>
              </Button>
              
              <Button variant="outline" className="w-full justify-between">
                <span className="flex items-center">
                  <FileText className="mr-2 h-4 w-4" />
                  Просмотреть все статьи
                </span>
              </Button>
              
              <Button variant="outline" className="w-full justify-between">
                <span className="flex items-center">
                  <TrendingUp className="mr-2 h-4 w-4" />
                  Настройки публикации
                </span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
