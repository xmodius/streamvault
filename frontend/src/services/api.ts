import type { Genre } from '@/lib/data';
import { API_URL, STORAGE_KEYS } from '@/utils/constants';

/**
 * Generic fetcher to handle JSON parsing and errors uniformly.
 */
async function fetcher<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_URL}${endpoint}`;

  // Abort after 3s so SSR doesn't hang when the backend is down
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      throw new Error(errorBody.error || `HTTP Error ${res.status}`);
    }

    return res.json();
  } finally {
    clearTimeout(timeout);
  }
}

export interface ContentSummary {
  id: string;
  title: string;
  description: string;
  release_year: number;
  rating: number;
  poster_url: string;
  genres: Genre[];
}

export interface AuthResponse {
  token: string;
  user: Record<string, unknown>;
}

export type ListType = 'watchlist' | 'favorites' | 'completed';
export type ListContentType = 'movie' | 'series';
export type HistoryContentType = 'movie' | 'series' | 'episode';

export interface UserProfileDto {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  subscriptionTier: 'free' | 'basic' | 'standard' | 'premium';
  isActive?: boolean;
  createdAt: string;
}

export interface UserListItem {
  id: number;
  user_id: string;
  content_id: string;
  content_type: ListContentType;
  list_type: ListType;
  title?: string;
  poster_url?: string;
}

export interface WatchHistoryItem {
  id: number;
  user_id: string;
  content_id: string;
  content_type: HistoryContentType;
  watched_at: string;
  progress: number;
  title?: string;
  poster_url?: string;
}

function getClientToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEYS.TOKEN);
}

function authHeaders(token?: string) {
  const active = token || getClientToken();
  if (!active) {
    throw new Error('Authentication required');
  }
  return { Authorization: `Bearer ${active}` };
}

// ==========================================
// Content Endpoints
// ==========================================

export async function getGenres() {
  return fetcher<Genre[]>('/content/genres', { cache: 'no-store' });
}

export async function getMovies(params?: { genre?: number; sort?: string; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.genre) query.append('genre', params.genre.toString());
  if (params?.sort) query.append('sort', params.sort);
  if (params?.limit) query.append('limit', params.limit.toString());
  
  // Disable caching for dev/demo purposes so we see changes immediately
  return fetcher<ContentSummary[]>(`/content/movies?${query.toString()}`, { cache: 'no-store' });
}

export async function getSeries(params?: { genre?: number; sort?: string; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.genre) query.append('genre', params.genre.toString());
  if (params?.sort) query.append('sort', params.sort);
  if (params?.limit) query.append('limit', params.limit.toString());
  
  return fetcher<ContentSummary[]>(`/content/series?${query.toString()}`, { cache: 'no-store' });
}

export async function searchContent(params: { q: string; genre?: number; year?: number; sort?: string; limit?: number }) {
  const query = new URLSearchParams();
  if (params.q) query.append('query', params.q);
  if (params.genre) query.append('genre', params.genre.toString());
  if (params.year) query.append('year', params.year.toString());
  if (params.sort) query.append('sort', params.sort);
  if (params.limit) query.append('limit', params.limit.toString());
  
  return fetcher<ContentSummary[]>(`/content/search?${query.toString()}`, { cache: 'no-store' });
}
// ==========================================
// Recommendation Endpoints
// ==========================================

export async function getSimilarContent(id: string) {
  try {
    return await fetcher<string[]>(`/recommendations/similar/${id}`);
  } catch {
    return [];
  }
}

export async function getPersonalizedRecommendations(historyIds: string[]) {
  try {
    return await fetcher<string[]>('/recommendations/personalized', {
      method: 'POST',
      body: JSON.stringify({ history_ids: historyIds })
    });
  } catch {
    return [];
  }
}

export async function getTrendingRecommendations() {
  try {
    return await fetcher<string[]>('/recommendations/trending');
  } catch {
    return [];
  }
}

// ==========================================
// Social / Content Discovery Endpoints
// ==========================================

export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  publishedAt: string;
  watchUrl: string;
  embedUrl: string;
  viralScore: number;
  tags: string[];
}

export async function getSocialTrending(params?: { region?: string; limit?: number; categoryId?: string }) {
  const q = new URLSearchParams();
  if (params?.region) q.append('region', params.region);
  if (params?.limit) q.append('limit', String(params.limit));
  if (params?.categoryId) q.append('categoryId', params.categoryId);
  try {
    return await fetcher<YouTubeVideo[]>(`/social/trending?${q.toString()}`, { cache: 'no-store' });
  } catch {
    return [];
  }
}

export async function searchSocialVideos(q: string, limit = 10) {
  try {
    return await fetcher<YouTubeVideo[]>(`/social/search?q=${encodeURIComponent(q)}&limit=${limit}`, { cache: 'no-store' });
  } catch {
    return [];
  }
}

export async function trackShare(contentId: string, contentType: string, platform: string, contentTitle?: string) {
  try {
    await fetcher<{ success: boolean }>('/social/share', {
      method: 'POST',
      body: JSON.stringify({ contentId, contentType, platform, contentTitle }),
    });
  } catch {}
}
// ==========================================
// Authentication Endpoints (Client Side)
// ==========================================

export async function login(email: string, password: string) {
  return fetcher<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function register(email: string, password: string, displayName: string) {
  return fetcher<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName }),
  });
}

export async function logout() {
  try {
    await fetcher<{ success: boolean; message: string }>('/auth/logout', {
      method: 'POST',
    });
  } finally {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  }
}

export async function getProfile(token?: string) {
  return fetcher<UserProfileDto>('/auth/me', {
    headers: authHeaders(token),
    cache: 'no-store',
  });
}

export async function updateProfile(input: { displayName?: string; avatarUrl?: string }, token?: string) {
  return fetcher<UserProfileDto>('/user/me', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(input),
  });
}

export async function getUserList(listType: ListType, token?: string) {
  return fetcher<UserListItem[]>(`/user/lists?list_type=${encodeURIComponent(listType)}`, {
    headers: authHeaders(token),
    cache: 'no-store',
  });
}

export async function addUserListItem(input: { contentId: string; contentType: ListContentType; listType: ListType }, token?: string) {
  return fetcher<{ success: boolean; item?: UserListItem; alreadyExists?: boolean }>('/user/lists', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      content_id: input.contentId,
      content_type: input.contentType,
      list_type: input.listType,
    }),
  });
}

export async function removeUserListItem(input: { contentId: string; contentType: ListContentType; listType: ListType }, token?: string) {
  return fetcher<{ success: boolean; removed: number }>('/user/lists', {
    method: 'DELETE',
    headers: authHeaders(token),
    body: JSON.stringify({
      content_id: input.contentId,
      content_type: input.contentType,
      list_type: input.listType,
    }),
  });
}

export async function getWatchHistory(token?: string) {
  return fetcher<WatchHistoryItem[]>('/user/history', {
    headers: authHeaders(token),
    cache: 'no-store',
  });
}

export async function updateWatchProgress(input: { contentId: string; contentType: HistoryContentType; progress: number }, token?: string) {
  return fetcher<WatchHistoryItem>('/user/history', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      content_id: input.contentId,
      content_type: input.contentType,
      progress: input.progress,
    }),
  });
}
