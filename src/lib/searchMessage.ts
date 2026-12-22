import type { MatchTier, SearchResult } from '@/lib/api';

export const EXAMPLE_SEARCHES = ['3 bedroom apartment in Lekki', '2 bedroom in Ikeja', 'Self-contained in Yaba', 'Land in Abuja'];

// Said above results that are close to, but not exactly, what was typed.
export function closeMatchMessage(tier: MatchTier, parsed: SearchResult['parsed']): string | null {
  const area = parsed?.location ? parsed.location.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : null;
  const beds = parsed?.bedrooms != null ? `${parsed.bedrooms}-bedroom` : null;
  const kind = parsed?.propertyType ? parsed.propertyType.replace(/_/g, ' ') : null;
  switch (tier) {
    case 'location_bedrooms':
      return area ? `No exact match for everything you typed. Showing ${beds ?? 'other'} properties in ${area}.` : null;
    case 'location':
      if (!area) return null;
      return beds
        ? `No exact ${beds} matches in ${area}. Showing other properties in ${area}.`
        : `No exact match for everything you typed. Showing other properties in ${area}.`;
    case 'attributes': {
      const what = [beds, kind].filter(Boolean).join(' ');
      return `We couldn’t match everything you typed. Showing ${what ? what + ' ' : ''}listings from other areas.`;
    }
    case 'text':
      return 'No exact match. Showing properties that mention what you typed.';
    default:
      return null;
  }
}
