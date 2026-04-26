import SkeletonRow from '@/components/SkeletonRow';

export default function Loading() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem', paddingBottom: '3rem' }}>
      {/* Hero placeholder */}
      <div 
        className="skeleton" 
        style={{ width: '100%', height: '80vh', borderRadius: '0' }} 
        aria-hidden="true"
      />
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--clr-text)' }}>Loading Movies...</h2>
          <SkeletonRow count={6} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--clr-text)' }}>Loading Series...</h2>
          <SkeletonRow count={6} />
        </div>
      </div>
    </div>
  );
}
