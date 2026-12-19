import type { ListingType, PricePeriod, PropertyType } from '@/types/property';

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
export const PRICE_PERIODS: PricePeriod[] = ['yearly', 'monthly', 'one_time', 'nightly'];
