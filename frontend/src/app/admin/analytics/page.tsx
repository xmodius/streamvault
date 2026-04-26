'use client';

import { useEffect, useState } from 'react';
import { getCookie } from 'cookies-next';

interface DashboardData {
  dailyEvents: { date: string; count: string }[];
  topContent: { id: string; title: string; play_count: string }[];
  abTests: { test_name: string; variant: string; users: string }[];
}

export default function AnalyticsDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = getCookie('auth_token');
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const res = await fetch(`${apiUrl}/api/analytics/dashboard`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Failed to fetch analytics');
        const json = await res.json();
        setData(json);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="container" style={{ padding: '4rem 1rem' }}>Loading analytics...</div>;
  if (error) return <div className="container" style={{ padding: '4rem 1rem', color: 'var(--clr-accent-2)' }}>{error}</div>;

  return (
    <div className="container" style={{ padding: '4rem 1rem' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Analytics Dashboard</h1>
      
      <div style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        {/* Daily Views */}
        <div style={{ background: 'var(--clr-surface-2)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--clr-text-muted)' }}>Daily Events (Last 7 Days)</h2>
          {data?.dailyEvents.length === 0 ? (
            <p>No data yet.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {data?.dailyEvents.map((d, i) => (
                <li key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--clr-border)' }}>
                  <span>{new Date(d.date).toLocaleDateString()}</span>
                  <span style={{ fontWeight: 'bold' }}>{d.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Top Content */}
        <div style={{ background: 'var(--clr-surface-2)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--clr-text-muted)' }}>Top Content by Plays</h2>
          {data?.topContent.length === 0 ? (
            <p>No data yet.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {data?.topContent.map((c, i) => (
                <li key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--clr-border)' }}>
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>{c.title}</span>
                  <span style={{ fontWeight: 'bold', color: 'var(--clr-primary)' }}>{c.play_count} plays</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* A/B Tests */}
        <div style={{ background: 'var(--clr-surface-2)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--clr-text-muted)' }}>A/B Test Exposures</h2>
          {data?.abTests.length === 0 ? (
            <p>No active tests.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {data?.abTests.map((t, i) => (
                <li key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--clr-border)' }}>
                  <span>{t.test_name} (Variant {t.variant})</span>
                  <span style={{ fontWeight: 'bold' }}>{t.users} users</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
