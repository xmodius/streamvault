export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

export const SORT_OPTIONS = [
  { value: 'rating', label: 'Top Rated' },
  { value: 'year', label: 'Newest First' },
  { value: 'title', label: 'A \u2013 Z' },
];

export const TIER_COLORS: Record<string, string> = {
  free: '#6b7280',
  basic: '#3b82f6',
  standard: '#8b5cf6',
  premium: '#f59e0b',
};

export const TIER_LABELS: Record<string, string> = {
  free: 'Free',
  basic: 'Basic',
  standard: 'Standard',
  premium: 'Premium',
};

export const STORAGE_KEYS = {
  TOKEN: 'sv_token',
  USER: 'sv_user',
  SEARCH_HISTORY: 'sv_search_history',
};
