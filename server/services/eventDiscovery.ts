import { EventDiscoveryResult } from './aiService.js';

interface KudaGoEvent {
  id: number;
  title: string;
  description?: string;
  place?: {
    id: number;
    title?: string;
    address?: string;
  };
  dates?: Array<{
    start: number;
    end: number;
  }>;
  price?: string;
  is_free?: boolean;
  categories?: string[];
}

interface KudaGoResponse {
  count: number;
  results: KudaGoEvent[];
}

export class EventDiscoveryService {
  private kudagoApiUrl = 'https://kudago.com/public-api/v1.4/events/';

  async discoverEvents(): Promise<EventDiscoveryResult[]> {
    const allEvents: EventDiscoveryResult[] = [];

    try {
      // Get events from KudaGo API for Novosibirsk (nsk)
      const events = await this.fetchKudaGoEvents();
      allEvents.push(...events);
      console.log(`Fetched ${events.length} events from KudaGo API`);
    } catch (error) {
      console.error('Failed to fetch events from KudaGo:', error);
    }

    // Add sample events if no events found from API
    if (allEvents.length === 0) {
      console.log('No events found from API, using sample events for Novosibirsk');
      allEvents.push(...this.getSampleEvents());
    }

    // Remove duplicates and sort by relevance
    const uniqueEvents = this.deduplicateEvents(allEvents);
    return uniqueEvents.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  private async fetchKudaGoEvents(): Promise<EventDiscoveryResult[]> {
    const events: EventDiscoveryResult[] = [];
    
    // Get current timestamp
    const now = Math.floor(Date.now() / 1000);

    try {
      const response = await fetch(
        `${this.kudagoApiUrl}?location=nsk&page_size=20&actual_since=${now}&fields=id,title,description,place,dates,price,is_free,categories&expand=place&order_by=-publication_date`,
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json',
            'Accept-Language': 'ru-RU,ru;q=0.9',
            'Referer': 'https://kudago.com/',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: KudaGoResponse = await response.json();

      for (const event of data.results) {
        // Clean HTML from description
        const description = this.cleanHtml(event.description || '');
        
        if (!description) continue;

        // Format dates
        let dateStr = 'Скоро';
        if (event.dates && event.dates.length > 0) {
          const startDate = new Date(event.dates[0].start * 1000);
          dateStr = startDate.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
          });
        }

        // Get location
        const location = event.place?.title || 'Новосибирск';

        events.push({
          title: event.title,
          description: description.substring(0, 500),
          category: this.categorizeKudaGoEvent(event.categories || []),
          location,
          date: dateStr,
          source: 'kudago',
          relevanceScore: this.calculateRelevance(event.title, description),
        });
      }
    } catch (error) {
      console.error('Error fetching KudaGo events:', error);
      throw error;
    }

    return events;
  }

  private cleanHtml(html: string): string {
    // Remove HTML tags
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }

  private categorizeKudaGoEvent(categories: string[]): string {
    const categoryMap: { [key: string]: string } = {
      'concert': 'культура',
      'exhibition': 'культура',
      'theater': 'культура',
      'festival': 'развлечения',
      'party': 'развлечения',
      'sport': 'спорт',
      'education': 'образование',
      'business-events': 'бизнес',
      'science-events': 'наука',
      'quest': 'развлечения',
      'photo': 'искусство',
      'kids': 'куда сходить',
      'entertainment': 'развлечения',
    };

    for (const category of categories) {
      if (categoryMap[category]) {
        return categoryMap[category];
      }
    }

    return 'куда сходить';
  }

  private categorizeEvent(title: string, description: string): string {
    const text = (title + ' ' + description).toLowerCase();

    if (text.includes('концерт') || text.includes('музык') || text.includes('театр') || text.includes('выставк')) {
      return 'Культура';
    }
    if (text.includes('спорт') || text.includes('матч') || text.includes('турнир') || text.includes('соревнован')) {
      return 'Спорт';
    }
    if (text.includes('конференц') || text.includes('семинар') || text.includes('бизнес') || text.includes('форум')) {
      return 'Бизнес';
    }
    if (text.includes('технолог') || text.includes('IT') || text.includes('программ') || text.includes('разработ')) {
      return 'Технологии';
    }
    if (text.includes('образован') || text.includes('лекц') || text.includes('мастер-класс') || text.includes('учеб')) {
      return 'Образование';
    }
    if (text.includes('праздник') || text.includes('фестивал') || text.includes('карнавал')) {
      return 'Праздники';
    }

    return 'События';
  }

  private calculateRelevance(title: string, description: string): number {
    let score = 0.5; // Base score

    const text = (title + ' ' + description).toLowerCase();

    // Boost for Novosibirsk-specific content
    if (text.includes('новосибирск') || text.includes('нск') || text.includes('сибирь')) {
      score += 0.3;
    }

    // Boost for current/upcoming events
    if (text.includes('сегодня') || text.includes('завтра') || text.includes('на неделе')) {
      score += 0.2;
    }

    // Boost for popular venues
    const venues = ['оперный театр', 'филармония', 'экспоцентр', 'сибэкспоцентр', 'академгородок'];
    if (venues.some(venue => text.includes(venue))) {
      score += 0.1;
    }

    return Math.min(score, 1.0);
  }

  private deduplicateEvents(events: EventDiscoveryResult[]): EventDiscoveryResult[] {
    const seen = new Set<string>();
    const unique: EventDiscoveryResult[] = [];

    for (const event of events) {
      const key = event.title.toLowerCase().trim();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(event);
      }
    }

    return unique;
  }

  private getSampleEvents(): EventDiscoveryResult[] {
    const sampleEvents = [
      {
        title: 'Выставка современного искусства в Сибирском художественном центре',
        description: 'Масштабная выставка работ современных сибирских художников. Представлены картины, скульптуры и инсталляции, отражающие жизнь и культуру Новосибирска. В рамках выставки запланированы мастер-классы и встречи с авторами.',
        category: 'искусство',
        location: 'Сибирский художественный центр',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.85,
      },
      {
        title: 'Концерт Новосибирского филармонического оркестра',
        description: 'Симфонический концерт под управлением дирижера Томаса Зандерлинга. В программе произведения Чайковского, Рахманинова и Прокофьева. Оркестр представит классические произведения русских композиторов в академическом исполнении.',
        category: 'культура',
        location: 'Новосибирская государственная филармония',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.9,
      },
      {
        title: 'Футбольный матч ФК "Сибирь" против московского "Спартака"',
        description: 'Важнейший матч чемпионата России по футболу. Новосибирский клуб "Сибирь" принимает на своем поле легендарный "Спартак". Ожидается полный стадион болельщиков и напряженная борьба за три очка.',
        category: 'спорт',
        location: 'Стадион "Спартак", Новосибирск',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.88,
      },
      {
        title: 'Бизнес-форум "Сибирь 2025: развитие и инвестиции"',
        description: 'Крупнейший бизнес-форум Сибири с участием предпринимателей, инвесторов и представителей власти. Обсуждение перспектив развития региона, инвестиционных проектов и новых технологий. Нетворкинг и выставка инновационных продуктов.',
        category: 'бизнес',
        location: 'Экспоцентр, Новосибирск',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.82,
      },
      {
        title: 'Научная лекция "Квантовые компьютеры: будущее уже здесь"',
        description: 'Открытая лекция профессора НГУ о развитии квантовых вычислений и их применении в науке и промышленности. Рассказ о последних достижениях российских ученых в этой области и перспективах квантовых технологий.',
        category: 'наука',
        location: 'Новосибирский государственный университет',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.83,
      },
      {
        title: 'Мастер-класс по робототехнике для детей',
        description: 'Увлекательный мастер-класс для школьников по основам робототехники и программирования. Дети научатся собирать и программировать простых роботов, познакомятся с основами инженерии. Занятие ведут опытные педагоги.',
        category: 'образование',
        location: 'Детский технопарк "Кванториум"',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.8,
      },
      {
        title: 'Фестиваль уличной еды "Вкусы Сибири"',
        description: 'Гастрономический фестиваль с участием лучших ресторанов и кафе города. Посетители смогут попробовать блюда сибирской, русской и международной кухни. Живая музыка, развлечения и конкурсы для всей семьи.',
        category: 'развлечения',
        location: 'Михайловская набережная',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.87,
      },
      {
        title: 'Семейный квест по историческим местам Новосибирска',
        description: 'Увлекательное приключение для всей семьи по центру города. Участники разгадывают загадки, узнают интересные факты об истории Новосибирска и посещают знаковые места. Подходит для детей от 7 лет.',
        category: 'куда сходить',
        location: 'Центр Новосибирска',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.86,
      },
      {
        title: 'Театральная премьера "Вишневый сад" в Красном факеле',
        description: 'Долгожданная премьера классической пьесы Чехова в современной интерпретации. Режиссер Тимофей Кулябин представляет свой взгляд на известное произведение. Яркие декорации и сильный актерский состав.',
        category: 'культура',
        location: 'Театр "Красный факел"',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.89,
      },
      {
        title: 'Зимний марафон "Сибирский характер"',
        description: 'Традиционный зимний марафон по улицам Новосибирска. Участники преодолевают дистанции 5, 10 и 21 км при любой погоде. Регистрация открыта для всех желающих, приглашаются любители и профессионалы.',
        category: 'спорт',
        location: 'Стартовая площадка у Оперного театра',
        date: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ru-RU'),
        source: 'sample',
        relevanceScore: 0.84,
      },
    ];

    // Return random subset of events to add variety
    const shuffled = sampleEvents.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3 + Math.floor(Math.random() * 3)); // Return 3-5 random events
  }
}
