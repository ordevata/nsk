/*
  # Создание системы автоматических новостей для Новосибирска
  
  1. Новые таблицы
    - `articles` - Статьи/новости
      - `id` (varchar, primary key, auto-generated UUID)
      - `title` (text, название статьи)
      - `slug` (text, unique, URL-friendly версия)
      - `excerpt` (text, краткое описание)
      - `content` (text, полный контент)
      - `category` (text, категория новости)
      - `imageUrl` (text, ссылка на изображение)
      - `imageAlt` (text, alt текст для изображения)
      - `tags` (json, массив тегов)
      - `status` (text, статус: published/draft/scheduled)
      - `views` (integer, количество просмотров)
      - `likes` (integer, количество лайков)
      - `publishedAt` (timestamp, дата публикации)
      - `scheduledFor` (timestamp, запланированная дата)
      - `generatedBy` (text, источник: ai/manual)
      - `eventSource` (text, источник события)
      - SEO поля
      - Временные метки
      
    - `ad_blocks` - Рекламные блоки
      - `id` (varchar, primary key)
      - `name` (text, название блока)
      - `content` (text, HTML контент)
      - `frequency` (text, частота показа)
      - `position` (text, позиция размещения)
      - `isActive` (boolean, активность)
      - `impressions` (integer, показы)
      - `clicks` (integer, клики)
      - Временные метки
      
    - `settings` - Настройки системы
      - Параметры города
      - Настройки AI и публикации
      - SEO конфигурация
      - API ключи
      
    - `seo_stats` - SEO статистика
      - Индексация в поисковиках
      - Общая статистика
      
  2. Безопасность
    - Включен RLS для всех таблиц
    - Публичный доступ на чтение опубликованных статей
    - Полный доступ для аутентифицированных пользователей (админы)
*/

-- Создание таблицы статей
CREATE TABLE IF NOT EXISTS articles (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  excerpt text NOT NULL,
  content text NOT NULL,
  category text NOT NULL,
  image_url text,
  image_alt text,
  tags json DEFAULT '[]'::json,
  status text NOT NULL DEFAULT 'published',
  views integer NOT NULL DEFAULT 0,
  likes integer NOT NULL DEFAULT 0,
  published_at timestamp DEFAULT now(),
  scheduled_for timestamp,
  generated_by text DEFAULT 'ai',
  event_source text,
  seo_meta_title text,
  seo_meta_description text,
  schema_markup json,
  faq json,
  read_time integer DEFAULT 5,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Создание таблицы рекламных блоков
CREATE TABLE IF NOT EXISTS ad_blocks (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  content text NOT NULL,
  frequency text NOT NULL DEFAULT 'every',
  position text NOT NULL DEFAULT 'between',
  is_active boolean NOT NULL DEFAULT true,
  impressions integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Создание таблицы настроек
CREATE TABLE IF NOT EXISTS settings (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  city_name text DEFAULT 'Новосибирск',
  admin_password text,
  articles_per_day integer NOT NULL DEFAULT 4,
  publish_start text DEFAULT '09:00',
  publish_end text DEFAULT '18:00',
  auto_publish boolean NOT NULL DEFAULT true,
  ai_model text DEFAULT 'anthropic/claude-3.5-sonnet',
  openrouter_api_key text,
  article_length integer DEFAULT 800,
  use_official_sites boolean DEFAULT true,
  use_social_media boolean DEFAULT true,
  use_event_calendars boolean DEFAULT true,
  use_news_aggregators boolean DEFAULT false,
  image_source text DEFAULT 'lorem-picsum',
  auto_add_images boolean DEFAULT true,
  optimize_images boolean DEFAULT true,
  enable_schema_org boolean DEFAULT true,
  enable_open_graph boolean DEFAULT true,
  enable_twitter_cards boolean DEFAULT true,
  enable_index_now boolean DEFAULT true,
  google_search_console_key text,
  bing_webmaster_key text,
  yandex_webmaster_key text,
  allow_gpt_bot boolean DEFAULT true,
  allow_claude boolean DEFAULT true,
  allow_perplexity boolean DEFAULT true,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Создание таблицы SEO статистики
CREATE TABLE IF NOT EXISTS seo_stats (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  total_articles integer DEFAULT 0,
  google_indexed integer DEFAULT 0,
  yandex_indexed integer DEFAULT 0,
  bing_indexed integer DEFAULT 0,
  avg_indexing_time integer DEFAULT 0,
  last_updated timestamp DEFAULT now()
);

-- Создание индексов для производительности
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);
CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);

-- Включение RLS
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_stats ENABLE ROW LEVEL SECURITY;

-- Политики для articles (публичное чтение опубликованных)
CREATE POLICY "Anyone can read published articles"
  ON articles FOR SELECT
  USING (status = 'published');

CREATE POLICY "Authenticated users can insert articles"
  ON articles FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update articles"
  ON articles FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete articles"
  ON articles FOR DELETE
  TO authenticated
  USING (true);

-- Политики для ad_blocks (публичное чтение активных)
CREATE POLICY "Anyone can read active ad blocks"
  ON ad_blocks FOR SELECT
  USING (is_active = true);

CREATE POLICY "Authenticated users can manage ad blocks"
  ON ad_blocks FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Политики для settings (только аутентифицированные)
CREATE POLICY "Authenticated users can read settings"
  ON settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can update settings"
  ON settings FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Политики для seo_stats (публичное чтение)
CREATE POLICY "Anyone can read seo stats"
  ON seo_stats FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can update seo stats"
  ON seo_stats FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Вставка начальных настроек
INSERT INTO settings (city_name, articles_per_day, auto_publish)
VALUES ('Новосибирск', 4, true)
ON CONFLICT (id) DO NOTHING;

-- Вставка начальной SEO статистики
INSERT INTO seo_stats (total_articles, google_indexed, yandex_indexed, bing_indexed)
VALUES (0, 0, 0, 0)
ON CONFLICT (id) DO NOTHING;