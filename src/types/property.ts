// Mirrors the backend canonical schema (api/src/models/Property.ts and
// api/src/services/ai/AIProvider.ts) and web/src/types/property.ts. Kept in
// sync by hand — a shared-types package is a reasonable later refactor now
// that there are two clients.

export type ListingType = 'rent' | 'sale' | 'shortlet';
export type PropertyType =
  | 'apartment'
  | 'duplex'
  | 'bungalow'
  | 'terrace'
  | 'detached_house'
  | 'semi_detached_house'
  | 'land'
  | 'commercial'
  | 'other';
export type PricePeriod = 'yearly' | 'monthly' | 'one_time' | 'nightly';
export type PropertyStatus = 'draft' | 'pending_review' | 'active' | 'inactive' | 'rejected';
export type UnavailableReason = 'sold' | 'rented' | 'withdrawn' | 'removed';

export interface PropertyPrice {
  amount: number;
  currency: string;
  period: PricePeriod;
}

// Charges on top of the price. Only `other` applies when not renting.
export interface PropertyFees {
  agency?: number;
  legal?: number;
  caution?: number;
  other?: number;
}

export interface PropertyLocation {
  country: string;
  state?: string;
  city: string;
  district?: string;
  address?: string;
}

export interface PropertySpecifications {
  bedrooms?: number;
  bathrooms?: number;
  sizeSqm?: number;
  amenities: string[];
}

// The AI-extracted draft — every field is nullable because it reflects only
// what the model found in the agent's free text (never invented).
export interface ListingDraft {
  title: string | null;
  description: string;
  listingType: ListingType | null;
  propertyType: PropertyType | null;
  price: { amount: number | null; currency: string | null; period: PricePeriod | null };
  fees?: Partial<Record<keyof PropertyFees, number | null>> | null;
  location: {
    country: string | null;
    state: string | null;
    city: string | null;
    district: string | null;
    address: string | null;
  };
  specifications: {
    bedrooms: number | null;
    bathrooms: number | null;
    sizeSqm: number | null;
    amenities: string[];
  };
}

export interface CreateListingInput {
  title: string;
  description: string;
  listingType: ListingType;
  propertyType: PropertyType;
  price: PropertyPrice;
  fees?: PropertyFees;
  location: PropertyLocation;
  specifications: PropertySpecifications;
  media: string[];
}

export interface Property extends CreateListingInput {
  _id: string;
  source: 'internal';
  status: PropertyStatus;
  unavailableReason?: UnavailableReason;
  unavailableAt?: string;
  rejectionReason?: string;
  approvalNoticePending?: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// Public search/detail shape — createdBy stripped, derived flags added.
export interface PublicProperty extends CreateListingInput {
  _id: string;
  source: 'internal';
  status: PropertyStatus;
  agentVerified: boolean;
  featured: boolean;
  googleIndexable: boolean;
  createdAt: string;
  updatedAt: string;
}
