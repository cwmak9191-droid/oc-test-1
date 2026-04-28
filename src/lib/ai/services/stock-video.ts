const PEXELS_API_KEY = process.env.PEXELS_API_KEY;
const PEXELS_BASE_URL = 'https://api.pexels.com/videos';

interface StockVideo {
  id: number;
  url: string;
  thumbnail: string;
  width: number;
  height: number;
  duration: number;
  user: { name: string; url: string };
}

export async function searchStockVideos(query: string, perPage: number = 5): Promise<StockVideo[]> {
  if (!PEXELS_API_KEY) {
    console.warn('PEXELS_API_KEY not configured, using fallback');
    return getFallbackVideos(query);
  }

  try {
    const response = await fetch(`${PEXELS_BASE_URL}/search?query=${encodeURIComponent(query)}&per_page=${perPage}`, {
      headers: { Authorization: PEXELS_API_KEY },
    });

    if (!response.ok) {
      throw new Error(`Pexels API error: ${response.status}`);
    }

    const data = await response.json();
    
    return data.videos?.map((v: { id: number; image?: string; url_files: { link: string; image: string; width: number; height: number; duration: number }[]; user: { name: string; url: string } }) => ({
      id: v.id,
      url: v.url_files?.[0]?.link || '',
      thumbnail: v.image || v.url_files?.[0]?.image || '',
      width: v.url_files?.[0]?.width || 1920,
      height: v.url_files?.[0]?.height || 1080,
      duration: v.url_files?.[0]?.duration || 10,
      user: v.user,
    })) || [];
  } catch (error) {
    console.error('Stock video search error:', error);
    return getFallbackVideos(query);
  }
}

function getFallbackVideos(query: string): StockVideo[] {
  return [
    {
      id: 0,
      url: '/placeholder.mp4',
      thumbnail: 'https://images.pexels.com/videos/1448735/free-video-1448735.jpg',
      width: 1920,
      height: 1080,
      duration: 15,
      user: { name: 'Pexels', url: 'https://pexels.com' },
    },
  ];
}

export async function getVideoById(id: number): Promise<StockVideo | null> {
  if (!PEXELS_API_KEY) return null;

  try {
    const response = await fetch(`${PEXELS_BASE_URL}/${id}`, {
      headers: { Authorization: PEXELS_API_KEY },
    });

    if (!response.ok) return null;

    const v: { id: number; image?: string; url_files: { link: string; image: string; width: number; height: number; duration: number }[]; user: { name: string; url: string } } = await response.json();
    
    return {
      id: v.id,
      url: v.url_files?.[0]?.link || '',
      thumbnail: v.image || v.url_files?.[0]?.image || '',
      width: v.url_files?.[0]?.width || 1920,
      height: v.url_files?.[0]?.height || 1080,
      duration: v.url_files?.[0]?.duration || 10,
      user: v.user,
    };
  } catch {
    return null;
  }
}