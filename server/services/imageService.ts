export interface ImageSearchResult {
  url: string;
  alt: string;
  width: number;
  height: number;
  source: string;
}

export class ImageService {
  private unsplashApiKey: string;
  private pixabayApiKey: string;

  constructor() {
    this.unsplashApiKey = process.env.UNSPLASH_API_KEY || '';
    this.pixabayApiKey = process.env.PIXABAY_API_KEY || '';
  }

  async findImage(query: string, source: 'unsplash' | 'pexels' | 'pixabay' = 'unsplash'): Promise<ImageSearchResult | null> {
    try {
      // If no API key available, use free URL-based service
      if (!this.unsplashApiKey && source === 'unsplash') {
        return this.getUnsplashSourceImage(query);
      }

      switch (source) {
        case 'unsplash':
          return await this.searchUnsplash(query);
        case 'pexels':
          return await this.searchPexels(query);
        case 'pixabay':
          return await this.searchPixabay(query);
        default:
          return await this.searchUnsplash(query);
      }
    } catch (error) {
      console.error(`Image search failed for "${query}":`, error);
      // Fallback to free URL-based service
      return this.getUnsplashSourceImage(query);
    }
  }

  // Free URL-based service - no API key needed!
  private getUnsplashSourceImage(query: string): ImageSearchResult {
    // Use Lorem Picsum as fallback - it's a free service that actually works
    // We use a random seed based on the query to get consistent images for the same query
    const seed = Math.abs(query.split('').reduce((a, b) => a + b.charCodeAt(0), 0));
    const url = `https://picsum.photos/seed/${seed}/800/600`;
    
    return {
      url,
      alt: query,
      width: 800,
      height: 600,
      source: 'picsum',
    };
  }

  private async searchUnsplash(query: string): Promise<ImageSearchResult | null> {
    const searchQuery = `${query} новосибирск russia siberia event`;
    
    try {
      const response = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(searchQuery)}&per_page=1&orientation=landscape`, {
        headers: {
          'Authorization': `Client-ID ${this.unsplashApiKey || ''}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Unsplash API error: ${response.status}`);
      }

      const data = await response.json();
      const photo = data.results[0];

      if (!photo) {
        return null;
      }

      return {
        url: photo.urls.regular,
        alt: photo.alt_description || query,
        width: photo.width,
        height: photo.height,
        source: 'unsplash',
      };
    } catch (error) {
      console.error('Unsplash search error:', error);
      return null;
    }
  }

  private async searchPexels(query: string): Promise<ImageSearchResult | null> {
    const searchQuery = `${query} новосибирск russia event`;
    
    try {
      const response = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(searchQuery)}&per_page=1&orientation=landscape`, {
        headers: {
          'Authorization': process.env.PEXELS_API_KEY || '',
        },
      });

      if (!response.ok) {
        throw new Error(`Pexels API error: ${response.status}`);
      }

      const data = await response.json();
      const photo = data.photos[0];

      if (!photo) {
        return null;
      }

      return {
        url: photo.src.large,
        alt: photo.alt || query,
        width: photo.width,
        height: photo.height,
        source: 'pexels',
      };
    } catch (error) {
      console.error('Pexels search error:', error);
      return null;
    }
  }

  private async searchPixabay(query: string): Promise<ImageSearchResult | null> {
    const searchQuery = `${query} новосибирск russia`;
    
    try {
      const response = await fetch(`https://pixabay.com/api/?key=${this.pixabayApiKey}&q=${encodeURIComponent(searchQuery)}&image_type=photo&orientation=horizontal&per_page=3&safesearch=true`);

      if (!response.ok) {
        throw new Error(`Pixabay API error: ${response.status}`);
      }

      const data = await response.json();
      const image = data.hits[0];

      if (!image) {
        return null;
      }

      return {
        url: image.largeImageURL,
        alt: image.tags || query,
        width: image.imageWidth,
        height: image.imageHeight,
        source: 'pixabay',
      };
    } catch (error) {
      console.error('Pixabay search error:', error);
      return null;
    }
  }

  generateImageQuery(title: string, category: string): string {
    const keywords = {
      'Культура': 'культура искусство театр концерт',
      'Спорт': 'спорт стадион соревнование',
      'Технологии': 'технологии компьютер инновации',
      'Бизнес': 'бизнес конференция офис',
      'Образование': 'образование университет лекция',
      'События': 'событие мероприятие люди',
    };

    const categoryKeywords = keywords[category as keyof typeof keywords] || 'событие мероприятие';
    
    // Extract key words from title
    const titleWords = title.toLowerCase()
      .split(' ')
      .filter(word => word.length > 3)
      .slice(0, 3)
      .join(' ');

    return `${titleWords} ${categoryKeywords}`;
  }
}
