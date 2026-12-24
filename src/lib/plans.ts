// Mirrors api/src/config/plans.ts and web/src/app/agent/upgrade/page.tsx by
// hand. Display-only — the backend config is the source of truth for what
// is enforced and priced.
export type PlanTier = 'free' | 'basic' | 'premium';

export const PLAN_DISPLAY: Record<PlanTier, { name: string; price: string; period: string; features: string[] }> = {
  free: {
    name: 'Free',
    // "NGN", not the ₦ symbol — matches every other price display in the app.
    price: 'NGN 0',
    period: 'forever',
    features: [
      '2 listings per month',
      'Standard placement in search results',
      'Limited statistics and performance (last 7 days)',
    ],
  },
  basic: {
    name: 'Basic',
    price: 'NGN 5,000',
    period: 'one-time, active 30 days',
    features: [
      '5 listings per month',
      'Priority placement in search results',
      '"Featured Lister" badge on your listings',
      'Full statistics and performance',
    ],
  },
  premium: {
    name: 'Premium',
    price: 'NGN 15,000',
    period: 'one-time, active 30 days',
    features: [
      'Unlimited listings',
      'Priority placement in search results',
      'Full statistics and performance',
      'New-listing emails to subscribed users',
      'Listings appear in Google search results',
    ],
  },
};
