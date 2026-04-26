/**
 * Formats minutes into a readable string (e.g. 145 -> "2h 25m")
 */
export function formatDuration(minutes: number): string {
  if (!minutes) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Formats a date string into a readable format (e.g. "January 2024")
 */
export function formatJoinedDate(dateStr: string | number | Date): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { 
      month: 'long', 
      year: 'numeric' 
    });
  } catch {
    return 'Unknown';
  }
}

/**
 * Truncates a string to a max length and appends an ellipsis
 */
export function truncateString(str: string, num: number): string {
  if (str?.length > num) {
    return str.slice(0, num) + '...';
  } else {
    return str;
  }
}

/**
 * Gets the initials for a display name (e.g. "Alex Morgan" -> "A")
 */
export function getAvatarInitial(name: string): string {
  return name && name.length > 0 ? name[0].toUpperCase() : 'U';
}
