export const normalizeGenres = (genres: any): Array<{id: number; name: string}> => {
  if (!genres) return [];
  if (Array.isArray(genres)) return genres;
  if (typeof genres === 'string') {
    try {
      const parsed = JSON.parse(genres);
      return Array.isArray(parsed) ? parsed : [];
    } catch { 
      return []; 
    }
  }
  return [];
};
