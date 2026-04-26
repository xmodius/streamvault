'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { API_ORIGIN } from '@/utils/constants';

export default function AdminImportPage() {
  const { token, user } = useAuth();
  const [tmdbId, setTmdbId] = useState('');
  const [type, setType] = useState('movie');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const [bulkInput, setBulkInput] = useState('');
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // If not admin, you'd typically redirect or show error, but we'll keep it simple
  if (!user) return <p>Loading...</p>;

  const handleSingleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tmdbId) return;
    setLoading(true);
    setStatus('');
    
    try {
      const res = await fetch(`${API_ORIGIN}/admin/import/tmdb`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ tmdbId, type })
      });
      
      const data = await res.json();
      if (res.ok) {
        setStatus(`Successfully imported: ${data.title}`);
        setTmdbId('');
      } else {
        setStatus(`Error: ${data.error}`);
      }
    } catch (err) {
      setStatus('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkInput) return;
    setBulkLoading(true);
    setBulkStatus('');
    
    try {
      const ids = bulkInput.split(',').map(s => s.trim()).filter(Boolean);
      const items = ids.map(id => ({ tmdbId: id, type })); // assuming all same type for now

      const res = await fetch(`${API_ORIGIN}/admin/import/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ items })
      });
      
      const data = await res.json();
      if (res.ok) {
        setBulkStatus(data.message || `Bulk import job started for ${items.length} items`);
        setBulkInput('');
      } else {
        setBulkStatus(`Error: ${data.error}`);
      }
    } catch (err) {
      setBulkStatus('Failed to connect to server');
    } finally {
      setBulkLoading(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto', color: 'white' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Content Curation & Import</h1>
      
      <div style={{ backgroundColor: '#18181b', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Single Import (TMDB)</h2>
        <form onSubmit={handleSingleImport} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Content Type</label>
            <select 
              value={type} 
              onChange={e => setType(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', backgroundColor: '#27272a', color: 'white', border: '1px solid #3f3f46' }}
            >
              <option value="movie">Movie</option>
              <option value="tv">Series (TV)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>TMDB ID</label>
            <input 
              type="text" 
              value={tmdbId} 
              onChange={e => setTmdbId(e.target.value)} 
              placeholder="e.g. 27205 for Inception"
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', backgroundColor: '#27272a', color: 'white', border: '1px solid #3f3f46' }}
            />
          </div>
          <button 
            type="submit" 
            disabled={loading}
            style={{ backgroundColor: '#e50914', color: 'white', padding: '0.75rem', borderRadius: '4px', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Importing...' : 'Fetch & Import'}
          </button>
          {status && <p style={{ color: status.startsWith('Error') ? '#ef4444' : '#10b981' }}>{status}</p>}
        </form>
      </div>

      <div style={{ backgroundColor: '#18181b', padding: '1.5rem', borderRadius: '8px' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Bulk Import</h2>
        <form onSubmit={handleBulkImport} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>TMDB IDs (comma-separated)</label>
            <textarea 
              value={bulkInput} 
              onChange={e => setBulkInput(e.target.value)} 
              placeholder="e.g. 27205, 155, 680"
              rows={4}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', backgroundColor: '#27272a', color: 'white', border: '1px solid #3f3f46' }}
            />
          </div>
          <button 
            type="submit" 
            disabled={bulkLoading}
            style={{ backgroundColor: '#3b82f6', color: 'white', padding: '0.75rem', borderRadius: '4px', border: 'none', cursor: bulkLoading ? 'not-allowed' : 'pointer' }}
          >
            {bulkLoading ? 'Starting Job...' : 'Start Bulk Import'}
          </button>
          {bulkStatus && <p style={{ color: bulkStatus.startsWith('Error') ? '#ef4444' : '#10b981' }}>{bulkStatus}</p>}
        </form>
      </div>
    </div>
  );
}
