// Strip trailing /api from the env var if present, since endpoint URLs already include the /api prefix
const rawBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
export const API_BASE = rawBase.replace(/\/api\/?$/, '');

export async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs: number = 10000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const fullUrl = url.startsWith('/') ? `${API_BASE}${url}` : url;

  try {
    console.log(`[Fetch] Requesting: ${fullUrl}`);
    const response = await fetch(fullUrl, {
      ...options,
      signal: controller.signal,
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error(`[Fetch] Timeout after ${timeoutMs}ms for ${url}`);
    } else {
      console.error(`[Fetch] Failed for ${url}:`, error.message);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
