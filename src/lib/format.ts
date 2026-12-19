import { colors } from '@/theme';
import type { ListingType, PricePeriod } from '@/types/property';

export function formatPrice(amount: number, currency: string, period: PricePeriod): string {
  const symbol = currency === 'NGN' ? '₦' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : `${currency} `;
  const value = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 }).format(amount);
  const suffix = period === 'one_time' ? '' : `/${period === 'nightly' ? 'night' : period.replace('ly', '')}`;
  return `${symbol}${value}${suffix}`;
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
