import { colors } from '@/theme';
import type { ListingType } from '@/types/property';

// Older listings were saved as "naira" etc., so normalise when displaying too.
const CURRENCY_SYMBOLS: Record<string, string> = {
  ngn: '₦', naira: '₦', '₦': '₦', n: '₦',
  usd: '$', dollar: '$', dollars: '$', $: '$',
  gbp: '£', pound: '£', pounds: '£', '£': '£',
  eur: '€', euro: '€', euros: '€', '€': '€',
};

export function formatMoney(amount: number, currency: string): string {
  const symbol = CURRENCY_SYMBOLS[currency.trim().toLowerCase()] ?? `${currency.trim().toUpperCase()} `;
  return `${symbol}${amount.toLocaleString()}`;
}

export function listingTypeLabel(type: ListingType): string {
  return type === 'sale' ? 'For Sale' : type === 'rent' ? 'For Rent' : 'Shortlet';
}

export function propertyTypeLabel(type: string): string {
  return type.replace(/_/g, ' ');
}

export function isInternational(country: string): boolean {
  return country.trim().toLowerCase() !== 'nigeria';
}

export const tagColors = {
  local: { bg: colors.surfaceLow, fg: colors.trustBlue },
  international: { bg: '#eef2f6', fg: '#475569' },
  featured: { bg: '#fdf6e3', fg: '#8a6d1f' },
  verified: { bg: '#e8f9f1', fg: colors.emeraldDark },
};
