import { Suspense } from 'react';
import BrowsePage from './page';

export const metadata = {
  title: 'Browse — StreamVault',
  description: 'Explore thousands of movies and series. Filter by genre, type, and more.',
};

export default function BrowseRoute() {
  return (
    <Suspense fallback={<div style={{ paddingTop: '120px', textAlign: 'center', color: 'var(--clr-text-muted)' }}>Loading…</div>}>
      <BrowsePage />
    </Suspense>
  );
}
