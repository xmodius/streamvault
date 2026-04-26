'use client';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ padding: '3rem', textAlign: 'center', background: 'var(--clr-surface-2)', borderRadius: 'var(--radius-lg)', maxWidth: '400px' }}>
        <h3 style={{ color: 'var(--clr-accent-2)', marginBottom: '0.5rem', fontSize: '1.5rem' }}>Something went wrong</h3>
        <p style={{ color: 'var(--clr-text-muted)' }}>We could not load the requested content. Our servers might be taking a quick nap.</p>
        <button className="btn btn-primary" style={{ marginTop: '1.5rem', width: '100%', justifyContent: 'center' }} onClick={() => reset()}>
          Try Again
        </button>
      </div>
    </div>
  );
}
