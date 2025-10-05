import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, RefreshCw, RotateCcw, Clock, Brain, Image, CheckCircle, Lightbulb, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Settings } from "@shared/schema";

export default function AdminSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery<Settings>({
    queryKey: ["/api/settings"],
  });

  const [formData, setFormData] = useState<Partial<Settings>>({});

  // Update form data when settings are loaded
  useEffect(() => {
    if (settings) {
      setFormData(settings);
    }
  }, [settings]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: Partial<Settings>) => {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update settings');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Настройки сохранены",
        description: "Все изменения были успешно применены",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось сохранить настройки",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateSettingsMutation.mutate(formData);
  };

  const handleReset = () => {
    if (settings) {
      setFormData(settings);
      toast({
        title: "Настройки сброшены",
        description: "Изменения отменены",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="space-y-6">
          <div className="h-8 bg-muted rounded animate-pulse" />
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6 space-y-4">
                    <div className="h-6 bg-muted rounded animate-pulse" />
                    <div className="space-y-3">
                      <div className="h-4 bg-muted rounded animate-pulse" />
                      <div className="h-10 bg-muted rounded animate-pulse" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="h-6 bg-muted rounded animate-pulse" />
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded animate-pulse" />
                    <div className="h-4 bg-muted rounded animate-pulse" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Настройки публикации</h1>
        <p className="text-muted-foreground">Настройте автоматическую генерацию и публикацию статей</p>
      </div>
      
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Settings */}
        <div className="lg:col-span-2 space-y-6">
          {/* Publication Frequency */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="text-primary mr-2" />
                Частота публикаций
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-sm font-medium mb-3 block">Количество статей в день</Label>
                <div className="flex items-center space-x-4">
                  <Slider
                    value={[formData.articlesPerDay || 4]}
                    onValueChange={([value]) => setFormData(prev => ({ ...prev, articlesPerDay: value }))}
                    max={10}
                    min={1}
                    step={1}
                    className="flex-1"
                    data-testid="slider-articles-per-day"
                  />
                  <span className="text-3xl font-bold text-primary w-16 text-center">
                    {formData.articlesPerDay || 4}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Система будет генерировать и публиковать указанное количество статей ежедневно
                </p>
              </div>
              
              <div className="border-t border-border pt-6">
                <Label className="text-sm font-medium mb-3 block">Время публикации</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Начало публикаций</Label>
                    <Input 
                      type="time" 
                      value={formData.publishStart || "09:00"}
                      onChange={(e) => setFormData(prev => ({ ...prev, publishStart: e.target.value }))}
                      className="mt-1"
                      data-testid="input-publish-start"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Конец публикаций</Label>
                    <Input 
                      type="time" 
                      value={formData.publishEnd || "18:00"}
                      onChange={(e) => setFormData(prev => ({ ...prev, publishEnd: e.target.value }))}
                      className="mt-1"
                      data-testid="input-publish-end"
                    />
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Статьи будут публиковаться равномерно в указанный временной диапазон
                </p>
              </div>
              
              <div className="border-t border-border pt-6">
                <div className="flex items-start space-x-3">
                  <Checkbox 
                    checked={formData.autoPublish}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, autoPublish: !!checked }))}
                    data-testid="checkbox-auto-publish"
                  />
                  <div>
                    <Label className="font-medium">Автоматическая публикация</Label>
                    <p className="text-sm text-muted-foreground">
                      Публиковать статьи автоматически без ручного подтверждения
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Site Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MapPin className="text-primary mr-2" />
                Основные настройки
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-sm font-medium mb-2 block">Название города</Label>
                <Input 
                  type="text" 
                  placeholder="Новосибирск"
                  value={formData.cityName || ""}
                  onChange={(e) => setFormData(prev => ({ ...prev, cityName: e.target.value }))}
                  data-testid="input-city-name"
                />
                <p className="text-sm text-muted-foreground mt-2">
                  Используется в заголовках и для поиска событий
                </p>
              </div>
              
              <div>
                <Label className="text-sm font-medium mb-2 block">Пароль администратора</Label>
                <Input 
                  type="password" 
                  placeholder="Введите новый пароль"
                  value={formData.adminPassword || ""}
                  onChange={(e) => setFormData(prev => ({ ...prev, adminPassword: e.target.value }))}
                  data-testid="input-admin-password"
                />
                <p className="text-sm text-muted-foreground mt-2">
                  Оставьте пустым, чтобы не менять текущий пароль
                </p>
              </div>
            </CardContent>
          </Card>
          
          {/* AI Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Brain className="text-primary mr-2" />
                Настройки ИИ генерации
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-sm font-medium mb-2 block">Модель ИИ (OpenRouter)</Label>
                <Select 
                  value={formData.aiModel || undefined}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, aiModel: value }))}
                >
                  <SelectTrigger data-testid="select-ai-model">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="anthropic/claude-3.5-sonnet">anthropic/claude-3.5-sonnet</SelectItem>
                    <SelectItem value="openai/gpt-4-turbo">openai/gpt-4-turbo</SelectItem>
                    <SelectItem value="google/gemini-pro-1.5">google/gemini-pro-1.5</SelectItem>
                    <SelectItem value="meta-llama/llama-3-70b">meta-llama/llama-3-70b</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground mt-2">
                  Выберите модель ИИ для генерации статей через OpenRouter API
                </p>
              </div>
              
              <div>
                <Label className="text-sm font-medium mb-2 block">API ключ OpenRouter</Label>
                <Input 
                  type="password" 
                  placeholder="sk-or-v1-..."
                  value={formData.openRouterApiKey || ""}
                  onChange={(e) => setFormData(prev => ({ ...prev, openRouterApiKey: e.target.value }))}
                  data-testid="input-api-key"
                />
                <p className="text-sm text-muted-foreground mt-2">
                  Получите ключ на openrouter.ai
                </p>
              </div>
              
              <div>
                <Label className="text-sm font-medium mb-3 block">Длина статьи (слов)</Label>
                <div className="flex items-center space-x-4">
                  <Slider
                    value={[formData.articleLength || 800]}
                    onValueChange={([value]) => setFormData(prev => ({ ...prev, articleLength: value }))}
                    max={1500}
                    min={300}
                    step={100}
                    className="flex-1"
                    data-testid="slider-article-length"
                  />
                  <span className="text-xl font-bold text-primary w-20 text-center">
                    {formData.articleLength || 800}
                  </span>
                </div>
              </div>
              
              <div className="border-t border-border pt-6">
                <Label className="text-sm font-medium mb-3 block">Источники поиска событий</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      checked={!!formData.useOfficialSites}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, useOfficialSites: !!checked }))}
                      data-testid="checkbox-official-sites"
                    />
                    <Label className="text-sm">Официальные сайты города</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      checked={!!formData.useSocialMedia}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, useSocialMedia: !!checked }))}
                      data-testid="checkbox-social-media"
                    />
                    <Label className="text-sm">Социальные сети</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      checked={!!formData.useEventCalendars}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, useEventCalendars: !!checked }))}
                      data-testid="checkbox-event-calendars"
                    />
                    <Label className="text-sm">Афиши и календари мероприятий</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      checked={!!formData.useNewsAggregators}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, useNewsAggregators: !!checked }))}
                      data-testid="checkbox-news-aggregators"
                    />
                    <Label className="text-sm">Новостные агрегаторы</Label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Image Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Image className="text-primary mr-2" />
                Настройки изображений
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-sm font-medium mb-2 block">Источник изображений</Label>
                <Select 
                  value={formData.imageSource || undefined}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, imageSource: value }))}
                >
                  <SelectTrigger data-testid="select-image-source">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lorem-picsum">Lorem Picsum (бесплатно, без API)</SelectItem>
                    <SelectItem value="unsplash">Unsplash (бесплатно)</SelectItem>
                    <SelectItem value="pexels">Pexels (бесплатно)</SelectItem>
                    <SelectItem value="pixabay">Pixabay (бесплатно)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-start space-x-3">
                <Checkbox 
                  checked={!!formData.autoAddImages}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, autoAddImages: !!checked }))}
                  data-testid="checkbox-auto-add-images"
                />
                <div>
                  <Label className="font-medium">Автоматически добавлять изображения</Label>
                  <p className="text-sm text-muted-foreground">
                    ИИ будет подбирать релевантные изображения к статьям
                  </p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <Checkbox 
                  checked={!!formData.optimizeImages}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, optimizeImages: !!checked }))}
                  data-testid="checkbox-optimize-images"
                />
                <div>
                  <Label className="font-medium">Оптимизировать изображения</Label>
                  <p className="text-sm text-muted-foreground">
                    Автоматическое сжатие для ускорения загрузки
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Quick Info Sidebar */}
        <div className="space-y-6">
          {/* Current Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CheckCircle className="text-primary mr-2" />
                Текущий статус
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <span className="text-sm text-muted-foreground">Система</span>
                  <span className="flex items-center text-green-600 font-medium">
                    <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
                    Работает
                  </span>
                </div>
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <span className="text-sm text-muted-foreground">Публикаций сегодня</span>
                  <span className="font-bold" data-testid="text-today-publications">
                    {formData.articlesPerDay || 4} из {formData.articlesPerDay || 4}
                  </span>
                </div>
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <span className="text-sm text-muted-foreground">Следующая публикация</span>
                  <span className="font-medium">Завтра в {formData.publishStart || "09:00"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">API статус</span>
                  <span className="flex items-center text-green-600 font-medium">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Подключен
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Быстрые действия</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Button 
                  className="w-full"
                  onClick={handleSave}
                  disabled={updateSettingsMutation.isPending}
                  data-testid="button-save-settings"
                >
                  <Save className="mr-2 h-4 w-4" />
                  {updateSettingsMutation.isPending ? "Сохраняю..." : "Сохранить изменения"}
                </Button>
                <Button 
                  variant="secondary" 
                  className="w-full"
                  data-testid="button-test-generation"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Тестовая генерация
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={handleReset}
                  data-testid="button-reset-settings"
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Сбросить к умолчаниям
                </Button>
              </div>
            </CardContent>
          </Card>
          
          {/* Tips */}
          <Card className="bg-gradient-to-br from-primary/5 to-secondary/5 border-primary/20">
            <CardContent className="p-6">
              <div className="flex items-start">
                <Lightbulb className="text-primary mr-3 mt-1 flex-shrink-0" />
                <div>
                  <h4 className="font-bold mb-2">Совет</h4>
                  <p className="text-sm text-muted-foreground">
                    Начните с 2-3 статей в день, чтобы оценить качество контента, 
                    затем увеличивайте количество по необходимости.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
