import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Pause, Trash2, Megaphone, TrendingUp, Palette, Ruler, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { AdBlock } from "@shared/schema";

export default function AdminAds() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: adBlocks, isLoading } = useQuery<AdBlock[]>({
    queryKey: ["/api/ad-blocks"],
  });

  const deleteAdMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/ad-blocks/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to delete ad block');
    },
    onSuccess: () => {
      toast({
        title: "Реклама удалена",
        description: "Рекламный блок был успешно удален",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/ad-blocks"] });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось удалить рекламный блок",
        variant: "destructive",
      });
    },
  });

  const toggleAdMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const response = await fetch(`/api/ad-blocks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ isActive: !isActive }),
      });
      if (!response.ok) throw new Error('Failed to toggle ad block');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Статус изменен",
        description: "Статус рекламного блока был обновлен",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/ad-blocks"] });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось изменить статус рекламного блока",
        variant: "destructive",
      });
    },
  });

  const getFrequencyText = (frequency: string) => {
    switch (frequency) {
      case 'every':
        return 'В каждой статье';
      case 'every-2':
        return 'Через 1 статью';
      case 'every-3':
        return 'Через 2 статьи';
      default:
        return frequency;
    }
  };

  const getPositionText = (position: string) => {
    switch (position) {
      case 'between':
        return 'Между статьями';
      case 'start':
        return 'В начале статьи';
      case 'middle':
        return 'В середине статьи';
      case 'end':
        return 'В конце статьи';
      default:
        return position;
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Управление рекламой</h1>
          <p className="text-muted-foreground">Добавляйте и настраивайте рекламные блоки</p>
        </div>
        <Button 
          data-testid="button-create-ad"
          className="flex items-center"
        >
          <Plus className="mr-2 h-4 w-4" />
          Создать рекламу
        </Button>
      </div>

      {/* Current Ads */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-muted rounded w-1/2" />
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="h-20 bg-muted rounded" />
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            {adBlocks?.map((adBlock, index) => (
              <Card key={adBlock.id} className="overflow-hidden">
                <CardHeader className={`text-white ${index % 2 === 0 ? 'bg-gradient-to-r from-primary to-secondary' : 'bg-gradient-to-r from-secondary to-accent'}`}>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center">
                      <Megaphone className="mr-2" />
                      {adBlock.name}
                    </CardTitle>
                    <Badge 
                      variant={adBlock.isActive ? "secondary" : "outline"} 
                      className={adBlock.isActive ? "bg-white/20 text-white" : ""}
                    >
                      {adBlock.isActive ? 'Активен' : 'Неактивен'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="mb-4">
                    <div className="bg-muted/30 rounded-lg p-4 mb-4" data-testid={`ad-content-${adBlock.id}`}>
                      <div dangerouslySetInnerHTML={{ __html: adBlock.content }} />
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Частота показа</label>
                      <Select defaultValue={adBlock.frequency}>
                        <SelectTrigger data-testid={`select-frequency-${adBlock.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="every">В каждой статье</SelectItem>
                          <SelectItem value="every-2">Через 1 статью</SelectItem>
                          <SelectItem value="every-3">Через 2 статьи</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-2">Позиция в статье</label>
                      <Select defaultValue={adBlock.position}>
                        <SelectTrigger data-testid={`select-position-${adBlock.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="between">Между статьями</SelectItem>
                          <SelectItem value="start">В начале статьи</SelectItem>
                          <SelectItem value="middle">В середине статьи</SelectItem>
                          <SelectItem value="end">В конце статьи</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Показов</p>
                        <p className="text-2xl font-bold" data-testid={`text-impressions-${adBlock.id}`}>
                          {adBlock.impressions.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Кликов</p>
                        <p className="text-2xl font-bold" data-testid={`text-clicks-${adBlock.id}`}>
                          {adBlock.clicks.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2 mt-6">
                    <Button 
                      className="flex-1"
                      data-testid={`button-edit-${adBlock.id}`}
                    >
                      <Edit className="mr-2 h-4 w-4" />
                      Редактировать
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => toggleAdMutation.mutate({ id: adBlock.id, isActive: adBlock.isActive })}
                      disabled={toggleAdMutation.isPending}
                      data-testid={`button-toggle-${adBlock.id}`}
                    >
                      <Pause className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => deleteAdMutation.mutate(adBlock.id)}
                      disabled={deleteAdMutation.isPending}
                      data-testid={`button-delete-${adBlock.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Add New Ad Placeholder */}
            <Card className="border-2 border-dashed border-border hover:border-primary transition-colors cursor-pointer">
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Plus className="text-primary h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold mb-2">Создать новую рекламу</h3>
                <p className="text-muted-foreground mb-6">Добавьте рекламный блок для показа на сайте</p>
                <Button data-testid="button-create-new-ad">
                  Начать
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>
      
      {/* Ad Creation Guide */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="text-primary mr-2" />
            Рекомендации по созданию рекламы
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-3">
                <Palette className="text-primary h-6 w-6" />
              </div>
              <h4 className="font-bold mb-2">Визуальный дизайн</h4>
              <p className="text-sm text-muted-foreground">
                Используйте яркие изображения и четкий текст. Размер баннера должен быть адаптивным для всех устройств.
              </p>
            </div>
            <div>
              <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mb-3">
                <Ruler className="text-secondary h-6 w-6" />
              </div>
              <h4 className="font-bold mb-2">Оптимальный размер</h4>
              <p className="text-sm text-muted-foreground">
                Рекомендуемые размеры: 728x90 (горизонтальный), 300x250 (квадратный), 160x600 (вертикальный).
              </p>
            </div>
            <div>
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-3">
                <Zap className="text-accent h-6 w-6" />
              </div>
              <h4 className="font-bold mb-2">Производительность</h4>
              <p className="text-sm text-muted-foreground">
                Оптимизируйте изображения для быстрой загрузки. Максимальный размер файла: 150 КБ.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
