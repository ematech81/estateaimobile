import { getCachedToken } from './tokenStorage';
import type {
  CreateListingInput,
  ListingDraft,
  Property,
  PropertyType,
  PublicProperty,
  UnavailableReason,
} from '@/types/property';

// EXPO_PUBLIC_* vars are inlined at build time. A phone can't reach
// "localhost" on your computer — see .env.example.
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public status: number,
    // A short machine-readable reason some errors carry, e.g. LISTING_LIMIT_REACHED.
    public code?: string,
  ) {
    super(message);
  }
}

// The AuthContext registers this so a 401 on an authenticated request signs
// the user out. Without it, an expired/revoked token leaves the app looking
// "logged in" while every call fails — far more likely on mobile, where an
// app can be resumed days after the 7-day token was issued.
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getCachedToken();

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    // fetch only rejects on network failure — no connection, wrong API URL, server down.
    throw new ApiClientError('Cannot reach the server. Check your internet connection and try again.', 0);
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Only treat 401 as "session expired" when we actually sent a token — a
    // 401 from /auth/login (wrong password) must not trigger a sign-out.
    // Nor must a mistyped current password when changing password.
    if (res.status === 401 && token && token === getCachedToken() && path !== '/users/me/password') onUnauthorized?.();
    throw new ApiClientError(body.message ?? 'Request failed', res.status, body.details?.code);
  }
  return body as T;
}

// Matches the backend's toPublicUser() (api/src/models/User.ts).
export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  phone?: string;
  businessName?: string;
  primaryLocation?: string;
  verificationStatus: 'unverified' | 'pending' | 'verified';
  emailVerified: boolean;
  planTier: 'free' | 'basic' | 'premium';
  planExpiresAt?: string;
  emailMarketingOptIn: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface ListingPerformance {
  id: string;
  title: string;
  city: string;
  status: string;
  unavailableReason?: 'sold' | 'rented' | 'withdrawn' | 'removed';
  views: number;
  uniqueVisitors: number;
  contactClicks: number;
  contactReveals: number;
}

// How many listings the signed-in user may still create this month.
export interface ListingQuota {
  tier: 'free' | 'basic' | 'premium';
  planName: string;
  limit: number | null; // null = unlimited
  used: number;
  remaining: number | null;
  canList: boolean;
  resetsAt: string;
}

export interface PerformanceReport {
  days: number;
  totals: { views: number; uniqueVisitors: number; contactClicks: number; contactReveals: number };
  daily: { date: string; views: number }[];
  listings: ListingPerformance[];
  // True on the Free plan: last 7 days and totals only, no per-listing breakdown.
  limited?: boolean;
}

export interface MyAnalytics {
  listingsByStatus: Record<string, number>;
  listingsByMonth: { month: string; count: number }[];
  limited?: boolean;
}

export interface SavedSearchFilters {
  q?: string;
  state?: string;
  city?: string;
  propertyType?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
}

export interface SavedSearch {
  _id: string;
  filters: SavedSearchFilters;
  alerts: boolean;
}

export interface SearchParams {
  featured?: boolean;
  q?: string;
  state?: string;
  city?: string;
  limit?: number;
  page?: number;
  international?: boolean;
  propertyType?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  agentId?: string;
}

// Which step of the search found these results. Anything but "exact" means the
// listings are close matches, not everything the visitor typed.
export type MatchTier = 'exact' | 'location_bedrooms' | 'location' | 'attributes' | 'text' | 'none';

export interface SearchResult {
  listings: PublicProperty[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  matchTier?: MatchTier;
  // What the typed text was read as; only present when text was searched.
  parsed?: {
    location?: string;
    bedrooms?: number;
    propertyType?: string;
    selfContained?: boolean;
    minPrice?: number;
    maxPrice?: number;
  };
}

export const api = {
  register: (input: {
    email: string;
    password: string;
    name: string;
    role: 'agent' | 'agency' | 'owner';
    phone?: string;
    businessName?: string;
    primaryLocation?: string;
  }) => request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(input) }),

  login: (input: { email: string; password: string; rememberMe?: boolean }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),

  forgotPassword: (email: string) =>
    request<{ message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  verifyEmail: (code: string) =>
    request<{ message: string }>('/auth/verify-email', { method: 'POST', body: JSON.stringify({ code }) }),

  resendVerification: () =>
    request<{ message: string; alreadyVerified: boolean }>('/auth/resend-verification', { method: 'POST' }),

  getMe: () => request<{ user: UserProfile }>('/users/me'),

  updateProfile: (input: {
    name?: string;
    phone?: string;
    businessName?: string;
    primaryLocation?: string;
    emailMarketingOptIn?: boolean;
  }) => request<{ user: UserProfile }>('/users/me', { method: 'PATCH', body: JSON.stringify(input) }),

  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    request<{ message: string; token?: string }>('/users/me/password', { method: 'PATCH', body: JSON.stringify(input) }),

  deleteAccount: (password: string) =>
    request<Record<string, never>>('/users/me', { method: 'DELETE', body: JSON.stringify({ password }) }),

  // Listing-inventory numbers only (visitor activity lives in performance).
  getMyAnalytics: () => request<MyAnalytics>('/analytics/mine'),

  getMyPerformance: (days: 7 | 30 | 90 = 30) => request<PerformanceReport>(`/analytics/performance?days=${days}`),

  // Returns a KoraPay hosted-checkout URL — opened in the system browser,
  // since the plan is activated by a server-to-server webhook, not in-app.
  initiateCheckout: (plan: 'basic' | 'premium') =>
    request<{ checkoutUrl: string; reference: string }>('/payments/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    }),

  getPaymentStatus: (reference: string) =>
    request<{ status: 'pending' | 'success' | 'failed'; plan: 'basic' | 'premium' }>(
      `/payments/${encodeURIComponent(reference)}`,
    ),

  cancelPlan: () => request<{ user: UserProfile }>('/payments/cancel', { method: 'POST' }),

  generateListingDraft: (text: string) =>
    request<{ draft: ListingDraft }>('/listings/draft', { method: 'POST', body: JSON.stringify({ text }) }),

  createListing: (input: CreateListingInput) =>
    request<{ listing: Property }>('/listings', { method: 'POST', body: JSON.stringify(input) }),

  updateListing: (id: string, input: Partial<CreateListingInput>) =>
    request<{ listing: Property }>(`/listings/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),

  deleteListing: (id: string) => request<Record<string, never>>(`/listings/${id}`, { method: 'DELETE' }),

  reportListing: (id: string, input: { reason: string; details?: string }) =>
    request<{ ok: boolean }>(`/listings/${id}/report`, { method: 'POST', body: JSON.stringify(input) }),

  getSavedSearches: () => request<{ searches: SavedSearch[] }>('/saved-searches'),

  saveSearch: (input: { filters: SavedSearchFilters; alerts: boolean }) =>
    request<{ search: SavedSearch }>('/saved-searches', { method: 'POST', body: JSON.stringify(input) }),

  setSavedSearchAlerts: (id: string, alerts: boolean) =>
    request<{ search: SavedSearch }>(`/saved-searches/${id}`, { method: 'PATCH', body: JSON.stringify({ alerts }) }),

  deleteSavedSearch: (id: string) => request<Record<string, never>>(`/saved-searches/${id}`, { method: 'DELETE' }),

  dismissApprovalNotice: (id: string) => request<void>(`/listings/${id}/dismiss-approval`, { method: 'POST' }),

  getMyListings: () => request<{ listings: Property[] }>('/listings/mine'),
  getListingQuota: () => request<ListingQuota>('/listings/quota'),

  setListingAvailability: (
    id: string,
    input: { available: true } | { available: false; reason: Exclude<UnavailableReason, 'removed'> },
  ) => request<{ listing: Property }>(`/listings/${id}/availability`, { method: 'PATCH', body: JSON.stringify(input) }),

  searchListings: (params: SearchParams = {}) => {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.featured) query.set('featured', 'true');
    if (params.state) query.set('state', params.state);
    if (params.city) query.set('city', params.city);
    if (params.limit) query.set('limit', String(params.limit));
    if (params.page) query.set('page', String(params.page));
    if (params.international != null) query.set('international', String(params.international));
    if (params.propertyType) query.set('propertyType', params.propertyType);
    if (params.minPrice != null) query.set('minPrice', String(params.minPrice));
    if (params.maxPrice != null) query.set('maxPrice', String(params.maxPrice));
    if (params.agentId) query.set('agentId', params.agentId);
    const qs = query.toString();
    return request<SearchResult>(`/listings${qs ? `?${qs}` : ''}`);
  },

  getListing: (id: string) => request<{ listing: PublicProperty }>(`/listings/${id}`),

  getListingContact: (id: string, visitorId: string) =>
    request<{ contact: { name: string; email: string; phone?: string; businessName?: string } }>(
      `/listings/${id}/contact`,
      { method: 'POST', body: JSON.stringify({ visitorId }) },
    ),

  getUploadSignature: () =>
    request<{ timestamp: number; signature: string; apiKey: string; cloudName: string; folder: string; allowedFormats?: string }>(
      '/uploads/signature',
      { method: 'POST' },
    ),

  // Fire-and-forget view / contact-click tracking. Never throws.
  trackEvent: async (propertyId: string, type: 'view' | 'contact_click', visitorId: string): Promise<void> => {
    try {
      await request('/events', { method: 'POST', body: JSON.stringify({ propertyId, type, visitorId }) });
    } catch {
      // ignore — tracking must never break a screen
    }
  },
};
