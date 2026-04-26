/**
 * Convert raw minutes to human-readable format.
 * e.g., 195 → "3h 15m", 45 → "45m", 120 → "2h"
 */
export function formatDuration(min: number): string {
  const m = Math.round(min);
  if (m <= 0) return '';
  if (m < 60) return `${m}m`;
  const hours = Math.floor(m / 60);
  const mins = m % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

/**
 * Format a rating for display.
 * Returns "N/A" for 0 or null values.
 */
export function formatRating(rating: number | null | undefined): string {
  const r = Number(rating);
  if (!r || r <= 0 || isNaN(r)) return 'N/A';
  return r.toFixed(1);
}
