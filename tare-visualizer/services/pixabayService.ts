
const API_KEY = '51236359-275fcaecc90ced8abde8669b5';

export interface PixabayImage {
  id: number;
  largeImageURL: string;
  webformatURL: string;
  previewURL: string;
  tags: string;
}

export const fetchImages = async (query: string): Promise<PixabayImage[]> => {
  const params = new URLSearchParams({
    key: API_KEY,
    q: query,
    image_type: 'photo',
    orientation: 'horizontal',
    safesearch: 'true',
    per_page: '8',
  });

  const API_URL = `https://pixabay.com/api/?${params.toString()}`;

  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Pixabay API request failed: ${response.status} ${response.statusText}`, errorText);
      return [];
    }
    
    const data = await response.json();
    return data.hits || [];

  } catch (error) {
    console.error('Error fetching images from Pixabay:', error);
    return [];
  }
};
