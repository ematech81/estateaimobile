import type { ListingType, PricePeriod, PropertyFees, PropertyType } from '@/types/property';

// Same option lists as web/src/lib/listingForm.ts, so an agent sees identical
// choices in both apps. The authoritative enums live server-side in
// api/src/modules/listings/listing.validation.ts.
export const LISTING_TYPES: ListingType[] = ['rent', 'sale', 'shortlet'];
export const PROPERTY_TYPES: PropertyType[] = [
  'apartment',
  'duplex',
  'bungalow',
  'terrace',
  'detached_house',
  'semi_detached_house',
  'land',
  'commercial',
  'other',
];
export const FEE_LABELS: Record<keyof PropertyFees, string> = {
  agency: 'Agency fee',
  legal: 'Legal fee',
  caution: 'Caution deposit',
  other: 'Other fees',
};

export function feeKeys(listingType: ListingType | ''): (keyof PropertyFees)[] {
  return listingType === 'rent' ? ['agency', 'legal', 'caution', 'other'] : ['other'];
}

export function totalPackage(price: number, fees: PropertyFees | undefined, listingType: ListingType | ''): number {
  return feeKeys(listingType).reduce((sum, key) => sum + (fees?.[key] ?? 0), price);
}

// What a card shows: the total package when there are extra fees, otherwise the
// price and how often it is paid.
export function headlinePrice(listing: { price: { amount: number; period: PricePeriod }; fees?: PropertyFees; listingType: ListingType }) {
  const amount = totalPackage(listing.price.amount, listing.fees, listing.listingType);
  return { amount, suffix: amount > listing.price.amount ? 'total package' : `/ ${listing.price.period.replace('_', ' ')}` };
}

export const REVIEW_NOTICE = 'Our team reviews every property before it goes live. This takes up to 24 hours.';

export const PRICE_PERIODS: PricePeriod[] = ['yearly', 'monthly', 'one_time', 'nightly'];
