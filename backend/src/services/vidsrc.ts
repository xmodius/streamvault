/**
 * VidSrc Service
 * VidSrc provides free streaming links using IMDB or TMDB IDs.
 * 
 * Embed URL format: https://vidsrc.net/embed/movie?tmdb={tmdb_id}
 * Or for TV: https://vidsrc.net/embed/tv?tmdb={tmdb_id}&season={s}&episode={e}
 */

export const VIDSRC_BASE_URL = 'https://vidsrc.net/embed';

export const getVidSrcMovieUrl = (tmdbId: string | number): string => {
  return `${VIDSRC_BASE_URL}/movie?tmdb=${tmdbId}`;
};

export const getVidSrcTvUrl = (tmdbId: string | number, season: number = 1, episode: number = 1): string => {
  return `${VIDSRC_BASE_URL}/tv?tmdb=${tmdbId}&season=${season}&episode=${episode}`;
};

/**
 * Advanced: VidSrc typically returns an iframe embed. 
 * If a custom player (like Shaka) is required to parse the m3u8 directly from VidSrc, 
 * this involves web scraping the iframe contents or using a headless browser, 
 * because VidSrc protects their raw m3u8 links with tokens/captchas.
 * For this integration, we will provide the embed URL to the frontend.
 * If the frontend uses Shaka Player, it can use the raw local HLS link as primary,
 * and fallback to an iframe render of VidSrc.
 */
