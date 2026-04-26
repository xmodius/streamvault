import { getCookie, setCookie } from 'cookies-next';

export interface AnalyticsEvent {
  user_id?: string;
  session_id: string;
  event_type: string;
  content_id?: string;
  metadata?: Record<string, any>;
  timestamp?: string;
}

class AnalyticsService {
  private queue: AnalyticsEvent[] = [];
  private flushInterval: ReturnType<typeof setInterval> | null = null;
  private sessionId: string;
  private userId: string | undefined;

  constructor() {
    this.sessionId = this.getOrCreateSessionId();
  }

  private getOrCreateSessionId(): string {
    if (typeof window === 'undefined') return 'server';
    let sid = getCookie('analytics_session_id') as string;
    if (!sid) {
      sid = crypto.randomUUID();
      setCookie('analytics_session_id', sid, { maxAge: 60 * 60 * 24 * 30 }); // 30 days
    }
    return sid;
  }

  public setUserId(id: string) {
    this.userId = id;
  }

  public track(event_type: string, content_id?: string, metadata?: Record<string, any>) {
    this.queue.push({
      user_id: this.userId,
      session_id: this.sessionId,
      event_type,
      content_id,
      metadata,
      timestamp: new Date().toISOString(),
    });

    if (!this.flushInterval) {
      this.flushInterval = setTimeout(() => this.flush(), 5000); // Flush every 5 seconds if queued
    }
  }

  private async flush() {
    if (this.queue.length === 0) return;
    
    const eventsToSend = [...this.queue];
    this.queue = [];
    this.flushInterval = null;

    try {
      const token = getCookie('auth_token');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

      await fetch(`${apiUrl}/api/analytics/events`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ events: eventsToSend }),
      });
    } catch (error) {
      console.error('Failed to flush analytics', error);
      // Re-queue on failure
      this.queue = [...eventsToSend, ...this.queue];
    }
  }
}

export const analytics = new AnalyticsService();
