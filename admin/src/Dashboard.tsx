import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, Box, Typography, CircularProgress } from '@mui/material';
import MovieIcon from '@mui/icons-material/Movie';
import TvIcon from '@mui/icons-material/Tv';
import PeopleIcon from '@mui/icons-material/People';
import CategoryIcon from '@mui/icons-material/Category';
import PublishIcon from '@mui/icons-material/Publish';
import DraftsIcon from '@mui/icons-material/Drafts';
import StorageIcon from '@mui/icons-material/Storage';
import SyncIcon from '@mui/icons-material/Sync';
import { useGetIdentity } from 'react-admin';
import { Button } from '@mui/material';

interface Stats {
  movies: number;
  series: number;
  users: number;
  genres: number;
  publishedMovies: number;
  publishedSeries: number;
  draftMovies: number;
  draftSeries: number;
  recentMovies: { id: string; title: string; rating: number; is_published: boolean; created_at: string }[];
  recentSeries: { id: string; title: string; rating: number; is_published: boolean; created_at: string }[];
}

const StatCard = ({ title, value, icon, color }: { title: string; value: number; icon: React.ReactNode; color: string }) => (
  <Card sx={{ flex: '1 1 200px', minWidth: 200 }}>
    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ bgcolor: color, color: '#fff', borderRadius: 2, p: 1.5, display: 'flex' }}>
        {icon}
      </Box>
      <Box>
        <Typography variant="h4" fontWeight="bold">{value}</Typography>
        <Typography variant="body2" color="text.secondary">{title}</Typography>
      </Box>
    </CardContent>
  </Card>
);

const NasCard = () => {
  const [syncing, setSyncing] = useState(false);
  const [status, setStatus] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem('sv_admin_token');
    fetch('/api/admin/nas/providers', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => setStatus(Array.isArray(data) ? data[0] : null))
      .catch(() => {});
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    const token = localStorage.getItem('sv_admin_token');
    try {
      const res = await fetch('/api/admin/nas/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: '/media/movies' })
      });
      const data = await res.json();
      if (res.ok) alert(`Sync started! Found ${data.files_count} files.`);
      else alert(`Sync failed: ${data.error}`);
    } catch (e) {
      alert('Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Card sx={{ flex: '1 1 100%', mt: 3, mb: 4 }}>
      <CardHeader 
        title="UGREEN NAS Management" 
        subheader={status ? `Connected to ${status.ip_address}` : 'No NAS configured'} 
        avatar={<StorageIcon sx={{ color: status ? '#22c55e' : '#94a3b8' }} />}
      />
      <CardContent>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="body1">{status ? status.name : 'Connect your NAS to start streaming your local media.'}</Typography>
            {status && (
              <Typography variant="caption" color="text.secondary">
                Type: {status.type.toUpperCase()} | IP: {status.ip_address}
              </Typography>
            )}
          </Box>
          <Button 
            variant="contained" 
            startIcon={syncing ? <CircularProgress size={20} color="inherit" /> : <SyncIcon />} 
            onClick={handleSync}
            disabled={!status || syncing}
            sx={{ bgcolor: '#6366f1', '&:hover': { bgcolor: '#4f46e5' } }}
          >
            {syncing ? 'Syncing...' : 'Sync Media'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const { identity } = useGetIdentity();

  useEffect(() => {
    const token = localStorage.getItem('sv_admin_token');
    fetch('/api/admin/stats', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setStats(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
  if (!stats) return <Box sx={{ p: 4 }}><Typography>Failed to load dashboard data.</Typography></Box>;

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom fontWeight="bold">
        Welcome back, {identity?.fullName || 'Admin'} 👋
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Here&apos;s an overview of your streaming platform.
      </Typography>

      {/* Stats Cards */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 3, mb: 4 }}>
        <StatCard title="Movies" value={stats.movies} icon={<MovieIcon />} color="#6366f1" />
        <StatCard title="Series" value={stats.series} icon={<TvIcon />} color="#ec4899" />
        <StatCard title="Users" value={stats.users} icon={<PeopleIcon />} color="#14b8a6" />
        <StatCard title="Genres" value={stats.genres} icon={<CategoryIcon />} color="#f59e0b" />
      </Box>

      {/* Content Status */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 4 }}>
        <StatCard title="Published Movies" value={stats.publishedMovies} icon={<PublishIcon />} color="#22c55e" />
        <StatCard title="Draft Movies" value={stats.draftMovies} icon={<DraftsIcon />} color="#94a3b8" />
        <StatCard title="Published Series" value={stats.publishedSeries} icon={<PublishIcon />} color="#22c55e" />
        <StatCard title="Draft Series" value={stats.draftSeries} icon={<DraftsIcon />} color="#94a3b8" />
      </Box>

      {/* Recent Content */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
        <Card sx={{ flex: '1 1 400px' }}>
          <CardHeader title="Recent Movies" />
          <CardContent>
            {stats.recentMovies.length === 0 ? (
              <Typography color="text.secondary">No movies yet.</Typography>
            ) : (
              stats.recentMovies.map(m => (
                <Box key={m.id} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid #eee' }}>
                  <Typography>{m.title}</Typography>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Typography variant="body2" color="text.secondary">⭐ {m.rating || '–'}</Typography>
                    <Typography variant="caption" sx={{ 
                      bgcolor: m.is_published ? '#dcfce7' : '#f1f5f9', 
                      color: m.is_published ? '#166534' : '#64748b',
                      px: 1, py: 0.3, borderRadius: 1 
                    }}>
                      {m.is_published ? 'Published' : 'Draft'}
                    </Typography>
                  </Box>
                </Box>
              ))
            )}
          </CardContent>
        </Card>

        <Card sx={{ flex: '1 1 400px' }}>
          <CardHeader title="Recent Series" />
          <CardContent>
            {stats.recentSeries.length === 0 ? (
              <Typography color="text.secondary">No series yet.</Typography>
            ) : (
              stats.recentSeries.map(s => (
                <Box key={s.id} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid #eee' }}>
                  <Typography>{s.title}</Typography>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Typography variant="body2" color="text.secondary">⭐ {s.rating || '–'}</Typography>
                    <Typography variant="caption" sx={{ 
                      bgcolor: s.is_published ? '#dcfce7' : '#f1f5f9', 
                      color: s.is_published ? '#166534' : '#64748b',
                      px: 1, py: 0.3, borderRadius: 1 
                    }}>
                      {s.is_published ? 'Published' : 'Draft'}
                    </Typography>
                  </Box>
                </Box>
              ))
            )}
          </CardContent>
        </Card>
      </Box>

      {/* NAS Management */}
      <NasCard />
    </Box>
  );
}
