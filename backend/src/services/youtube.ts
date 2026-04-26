import axios from 'axios';

const YT_BASE = 'https://www.googleapis.com/youtube/v3';

export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  duration: string;
  tags: string[];
  categoryId: string;
  embedUrl: string;
  watchUrl: string;
  viralScore: number;
}

function apiKey(): string {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error('YOUTUBE_API_KEY is not configured');
  return key;
}

function mapItem(item: any): Omit<YouTubeVideo, 'viralScore'> {
  const vid = typeof item.id === 'string' ? item.id : item.id?.videoId ?? '';
  return {
    id: vid,
    title: item.snippet?.title ?? '',
    description: item.snippet?.description ?? '',
    thumbnail:
      item.snippet?.thumbnails?.maxres?.url ??
      item.snippet?.thumbnails?.high?.url ??
      item.snippet?.thumbnails?.medium?.url ?? '',
    channelTitle: item.snippet?.channelTitle ?? '',
    publishedAt: item.snippet?.publishedAt ?? '',
    viewCount: parseInt(item.statistics?.viewCount ?? '0', 10),
    likeCount: parseInt(item.statistics?.likeCount ?? '0', 10),
    commentCount: parseInt(item.statistics?.commentCount ?? '0', 10),
    duration: item.contentDetails?.duration ?? 'PT0S',
    tags: item.snippet?.tags ?? [],
    categoryId: item.snippet?.categoryId ?? '',
    embedUrl: `https://www.youtube.com/embed/${vid}`,
    watchUrl: `https://www.youtube.com/watch?v=${vid}`,
  };
}

export function computeViralScore(video: Omit<YouTubeVideo, 'viralScore'>): number {
  const ageMs = Date.now() - new Date(video.publishedAt).getTime();
  const ageHours = Math.max(ageMs / 3_600_000, 1);

  // Engagement rate: likes + comments weighted higher, relative to views
  const engagementRate =
    video.viewCount > 0 ? (video.likeCount + video.commentCount * 2) / video.viewCount : 0;

  // View velocity: views per hour (log-scaled to avoid domination by mega-viral videos)
  const viewVelocity = Math.log1p(video.viewCount / ageHours);

  // Recency decay — videos older than 7 days lose score
  const recencyFactor = Math.exp(-ageHours / (7 * 24));

  const raw = viewVelocity * 10 + engagementRate * 800 + recencyFactor * 25;
  return Math.min(100, Math.round(raw));
}

export async function fetchTrendingVideos(
  regionCode = 'US',
  maxResults = 20,
  videoCategoryId?: string,
): Promise<YouTubeVideo[]> {
  const params: Record<string, any> = {
    part: 'snippet,statistics,contentDetails',
    chart: 'mostPopular',
    regionCode,
    maxResults,
    key: apiKey(),
  };
  if (videoCategoryId) params.videoCategoryId = videoCategoryId;

  const { data } = await axios.get(`${YT_BASE}/videos`, { params });
  return (data.items ?? []).map((item: any) => {
    const base = mapItem(item);
    return { ...base, viralScore: computeViralScore(base) };
  });
}

export async function searchVideos(query: string, maxResults = 10): Promise<YouTubeVideo[]> {
  const searchRes = await axios.get(`${YT_BASE}/search`, {
    params: {
      part: 'snippet',
      q: query,
      type: 'video',
      maxResults,
      key: apiKey(),
    },
  });

  const ids: string = (searchRes.data.items ?? [])
    .map((i: any) => i.id?.videoId)
    .filter(Boolean)
    .join(',');

  if (!ids) return [];

  const detailRes = await axios.get(`${YT_BASE}/videos`, {
    params: { part: 'snippet,statistics,contentDetails', id: ids, key: apiKey() },
  });

  return (detailRes.data.items ?? []).map((item: any) => {
    const base = mapItem(item);
    return { ...base, viralScore: computeViralScore(base) };
  });
}

export async function fetchVideoById(videoId: string): Promise<YouTubeVideo | null> {
  const { data } = await axios.get(`${YT_BASE}/videos`, {
    params: { part: 'snippet,statistics,contentDetails', id: videoId, key: apiKey() },
  });

  if (!data.items?.length) return null;
  const base = mapItem(data.items[0]);
  return { ...base, viralScore: computeViralScore(base) };
}
