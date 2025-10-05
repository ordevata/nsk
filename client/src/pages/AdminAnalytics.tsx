import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Article } from "@shared/schema";
import { Eye, TrendingUp, Calendar, BarChart3 } from "lucide-react";
import { Link } from "wouter";

export default function AdminAnalytics() {
  const { data: articles, isLoading } = useQuery<Article[]>({
    queryKey: ["/api/articles", { status: "published", limit: 100 }],
  });

  const sortedByViews = [...(articles || [])].sort((a, b) => b.views - a.views);
  const topArticles = sortedByViews.slice(0, 10);
  
  const totalViews = articles?.reduce((sum, article) => sum + article.views, 0) || 0;
  const totalLikes = articles?.reduce((sum, article) => sum + article.likes, 0) || 0;
  const avgViews = articles && articles.length > 0 ? Math.round(totalViews / articles.length) : 0;

  const today = new Date();
  const todaysArticles = articles?.filter(article => {
    if (!article.publishedAt) return false;
    const publishDate = new Date(article.publishedAt);
    return publishDate.toDateString() === today.toDateString();
  }) || [];
  
  const todaysViews = todaysArticles.reduce((sum, article) => sum + article.views, 0);

  const categoryStats = articles?.reduce((acc, article) => {
    const category = article.category;
    if (!acc[category]) {
      acc[category] = { views: 0, count: 0 };
    }
    acc[category].views += article.views;
    acc[category].count += 1;
    return acc;
  }, {} as Record<string, { views: number; count: number }>) || {};

  const topCategories = Object.entries(categoryStats)
    .sort(([, a], [, b]) => b.views - a.views)
    .slice(0, 5);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Аналитика</h1>
        <p className="text-muted-foreground">
          Статистика посещаемости и популярности статей
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Всего просмотров</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalViews.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              За все время
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Сегодня</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todaysViews.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {todaysArticles.length} статей опубликовано
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Средние просмотры</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgViews}</div>
            <p className="text-xs text-muted-foreground">
              На статью
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Всего лайков</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalLikes.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              От читателей
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Top Articles */}
        <Card>
          <CardHeader>
            <CardTitle>Топ-10 статей по просмотрам</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-16 bg-muted animate-pulse rounded" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {topArticles.map((article, index) => (
                  <div
                    key={article.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center space-x-3 flex-1">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/article/${article.slug}`}
                          className="text-sm font-medium hover:underline truncate block"
                        >
                          {article.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {article.category}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 text-sm">
                      <div className="flex items-center space-x-1">
                        <Eye className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{article.views.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Category Stats */}
        <Card>
          <CardHeader>
            <CardTitle>Популярные категории</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topCategories.map(([category, stats]) => (
                <div key={category} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium capitalize">{category}</span>
                    <span className="text-muted-foreground">
                      {stats.views.toLocaleString()} просмотров
                    </span>
                  </div>
                  <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="absolute left-0 top-0 h-full bg-primary transition-all"
                      style={{
                        width: `${totalViews > 0 ? Math.min(100, (stats.views / totalViews) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stats.count} {stats.count === 1 ? 'статья' : 'статей'}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
