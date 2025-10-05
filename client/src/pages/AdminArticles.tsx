import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Filter, Edit, Eye, Trash2, Plus, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Article } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { ru } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";

export default function AdminArticles() {
  const [filters, setFilters] = useState({
    status: "",
    category: "",
    search: "",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const articlesPerPage = 10;
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    excerpt: "",
    content: "",
    category: "",
    tags: [] as string[],
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: articles, isLoading } = useQuery<Article[]>({
    queryKey: ["/api/articles"],
  });

  const deleteArticleMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/articles/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to delete article');
    },
    onSuccess: () => {
      toast({
        title: "Статья удалена",
        description: "Статья была успешно удалена",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/articles"] });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось удалить статью",
        variant: "destructive",
      });
    },
  });

  const updateArticleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Article> }) => {
      return await apiRequest('PATCH', `/api/articles/${id}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Статья обновлена",
        description: "Изменения успешно сохранены",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/articles"] });
      setEditingArticle(null);
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить статью",
        variant: "destructive",
      });
    },
  });

  const handleEditArticle = (article: Article) => {
    setEditingArticle(article);
    setEditForm({
      title: article.title,
      excerpt: article.excerpt,
      content: article.content,
      category: article.category,
      tags: article.tags || [],
    });
  };

  const handleSaveArticle = () => {
    if (!editingArticle) return;
    updateArticleMutation.mutate({
      id: editingArticle.id,
      data: editForm,
    });
  };

  // Filter articles
  const filteredArticles = articles?.filter((article) => {
    const matchesStatus = !filters.status || filters.status === 'all' || article.status === filters.status;
    const matchesCategory = !filters.category || filters.category === 'all' || article.category === filters.category;
    const matchesSearch = !filters.search || 
      article.title.toLowerCase().includes(filters.search.toLowerCase()) ||
      article.excerpt.toLowerCase().includes(filters.search.toLowerCase());
    
    return matchesStatus && matchesCategory && matchesSearch;
  }) || [];

  const paginatedArticles = filteredArticles.slice(
    (currentPage - 1) * articlesPerPage,
    currentPage * articlesPerPage
  );

  const totalPages = Math.ceil(filteredArticles.length / articlesPerPage);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <Badge className="bg-green-100 text-green-700">Опубликовано</Badge>;
      case 'draft':
        return <Badge variant="outline">Черновик</Badge>;
      case 'scheduled':
        return <Badge className="bg-amber-100 text-amber-700">Запланировано</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getCategoryBadge = (category: string) => {
    const colors: { [key: string]: string } = {
      'Культура': 'bg-primary/10 text-primary',
      'Технологии': 'bg-secondary/10 text-secondary', 
      'Спорт': 'bg-destructive/10 text-destructive',
      'Бизнес': 'bg-accent/10 text-accent',
    };

    return (
      <Badge className={colors[category] || 'bg-muted text-muted-foreground'}>
        {category}
      </Badge>
    );
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Управление статьями</h1>
          <p className="text-muted-foreground">Все опубликованные и запланированные статьи</p>
        </div>
        <Button 
          data-testid="button-create-article"
          className="flex items-center"
        >
          <Plus className="mr-2 h-4 w-4" />
          Создать вручную
        </Button>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Статус</label>
              <Select 
                value={filters.status} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger data-testid="select-status-filter">
                  <SelectValue placeholder="Все статьи" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статьи</SelectItem>
                  <SelectItem value="published">Опубликованные</SelectItem>
                  <SelectItem value="draft">Черновики</SelectItem>
                  <SelectItem value="scheduled">Запланированные</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Категория</label>
              <Select 
                value={filters.category} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger data-testid="select-category-filter">
                  <SelectValue placeholder="Все категории" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все категории</SelectItem>
                  <SelectItem value="Культура">Культура</SelectItem>
                  <SelectItem value="Технологии">Технологии</SelectItem>
                  <SelectItem value="Спорт">Спорт</SelectItem>
                  <SelectItem value="Бизнес">Бизнес</SelectItem>
                  <SelectItem value="Куда сходить">Куда сходить</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Дата</label>
              <Input 
                type="date" 
                data-testid="input-date-filter"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Поиск</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input 
                  placeholder="Поиск по названию..." 
                  className="pl-10"
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  data-testid="input-search-filter"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Articles Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6">
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-muted rounded animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded animate-pulse" />
                      <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/30">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">
                      <input type="checkbox" className="rounded border-border" />
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Название</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Категория</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Дата публикации</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Просмотры</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Статус</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedArticles.map((article) => (
                    <tr key={article.id} className="hover:bg-muted/10 transition-colors" data-testid={`row-article-${article.id}`}>
                      <td className="px-6 py-4">
                        <input type="checkbox" className="rounded border-border" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          {article.imageUrl ? (
                            <img 
                              src={article.imageUrl}
                              alt={article.title}
                              className="w-12 h-12 rounded object-cover mr-3"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded bg-muted mr-3 flex items-center justify-center">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium" data-testid={`text-title-${article.id}`}>{article.title}</p>
                            <p className="text-sm text-muted-foreground">
                              {article.generatedBy === 'ai' ? 'Сгенерировано ИИ' : 'Создано вручную'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getCategoryBadge(article.category)}
                      </td>
                      <td className="px-6 py-4 text-sm" data-testid={`text-date-${article.id}`}>
                        {article.publishedAt && typeof article.publishedAt === 'string' ? 
                          formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true, locale: ru }) :
                          (article.createdAt && typeof article.createdAt === 'string' ? formatDistanceToNow(new Date(article.createdAt), { addSuffix: true, locale: ru }) : '')
                        }
                      </td>
                      <td className="px-6 py-4 text-sm" data-testid={`text-views-${article.id}`}>
                        {article.views.toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(article.status)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEditArticle(article)}
                            data-testid={`button-edit-${article.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            data-testid={`button-view-${article.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => deleteArticleMutation.mutate(article.id)}
                            disabled={deleteArticleMutation.isPending}
                            data-testid={`button-delete-${article.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-border flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Показано {(currentPage - 1) * articlesPerPage + 1}-{Math.min(currentPage * articlesPerPage, filteredArticles.length)} из {filteredArticles.length} статей
                  </p>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      data-testid="button-prev-page"
                    >
                      Назад
                    </Button>
                    
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const pageNum = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(pageNum)}
                          data-testid={`button-page-${pageNum}`}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      data-testid="button-next-page"
                    >
                      Далее
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editingArticle} onOpenChange={(open) => !open && setEditingArticle(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Редактировать статью</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Заголовок</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                data-testid="input-edit-title"
              />
            </div>

            <div>
              <Label htmlFor="edit-category">Категория</Label>
              <Select 
                value={editForm.category}
                onValueChange={(value) => setEditForm({ ...editForm, category: value })}
              >
                <SelectTrigger data-testid="select-edit-category">
                  <SelectValue placeholder="Выберите категорию" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="культура">культура</SelectItem>
                  <SelectItem value="спорт">спорт</SelectItem>
                  <SelectItem value="бизнес">бизнес</SelectItem>
                  <SelectItem value="образование">образование</SelectItem>
                  <SelectItem value="развлечения">развлечения</SelectItem>
                  <SelectItem value="наука">наука</SelectItem>
                  <SelectItem value="искусство">искусство</SelectItem>
                  <SelectItem value="куда сходить">куда сходить</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="edit-excerpt">Краткое описание</Label>
              <Textarea
                id="edit-excerpt"
                value={editForm.excerpt}
                onChange={(e) => setEditForm({ ...editForm, excerpt: e.target.value })}
                rows={3}
                data-testid="textarea-edit-excerpt"
              />
            </div>

            <div>
              <Label htmlFor="edit-content">Содержание статьи</Label>
              <Textarea
                id="edit-content"
                value={editForm.content}
                onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                rows={15}
                data-testid="textarea-edit-content"
              />
            </div>

            <div>
              <Label htmlFor="edit-tags">Теги (через запятую)</Label>
              <Input
                id="edit-tags"
                value={editForm.tags.join(', ')}
                onChange={(e) => setEditForm({ ...editForm, tags: e.target.value.split(',').map(t => t.trim()) })}
                data-testid="input-edit-tags"
              />
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setEditingArticle(null)}
              data-testid="button-cancel-edit"
            >
              Отмена
            </Button>
            <Button 
              onClick={handleSaveArticle}
              disabled={updateArticleMutation.isPending}
              data-testid="button-save-edit"
            >
              {updateArticleMutation.isPending ? 'Сохранение...' : 'Сохранить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
