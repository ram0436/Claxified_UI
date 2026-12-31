/**
 * Plans shown on My Claxified > Packages & Billing.
 *
 * The Claxified API has no plan, subscription, payment or invoice endpoint yet,
 * so the plans are described here, in one place. When the API provides them,
 * map its response to these types and drop the constants. Nothing here grants
 * or limits anything: it is display data only.
 */
export type PlanId = 'free' | 'growth' | 'premium';

export type PlanFeatureValue =
  | { kind: 'available' }
  | { kind: 'unavailable' }
  | { kind: 'included' }
  /** Free for a limited time. */
  | { kind: 'trial'; text: string }
  /** Usage limit; `strong` for the headline limit. */
  | { kind: 'limit'; amount: number; strong?: boolean }
  | { kind: 'level'; text: string };

export interface PlanFeatureRow {
  label: string;
  /** Material icon name, or 'google' for the Google logo. */
  icon: string;
  highlight?: boolean;
  values: Record<PlanId, PlanFeatureValue>;
}

export interface PlanHighlight {
  icon: 'check' | 'clock' | 'google';
  text: string;
  /** Bold ending, e.g. "(Included)". */
  strongText?: string;
  strong?: boolean;
}

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  shortName: string;
  tagline: string;
  price: number;
  period: string;
  highlights: PlanHighlight[];
}

const AVAILABLE: PlanFeatureValue = { kind: 'available' };
const INCLUDED: PlanFeatureValue = { kind: 'included' };
const FREE_MONTH: PlanFeatureValue = { kind: 'trial', text: 'Free for 1 Month' };
const level = (text: string): PlanFeatureValue => ({ kind: 'level', text });
const limit = (amount: number, strong = false): PlanFeatureValue => ({
  kind: 'limit',
  amount,
  strong,
});

/** No subscription API: every account is on the free plan. */
export const CURRENT_PLAN_ID: PlanId = 'free';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free Plan',
    shortName: 'Free',
    tagline: 'Get started with the basics.',
    price: 0,
    period: 'forever',
    highlights: [
      { icon: 'clock', text: 'Business Mini Website: Free for 1 Month', strong: true },
      { icon: 'google', text: 'Google Rating: Free for 1 Month', strong: true },
    ],
  },
  {
    id: 'growth',
    name: 'Growth Plan',
    shortName: 'Growth',
    tagline: 'More visibility and business growth.',
    price: 499,
    period: '/ month',
    highlights: [
      { icon: 'check', text: 'Business mini website', strongText: '(Included)' },
      { icon: 'check', text: 'Google Rating (Included)', strong: true },
      { icon: 'check', text: 'Higher service offerings (18)' },
      { icon: 'check', text: 'Advanced analytics and lead management' },
    ],
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    shortName: 'Premium',
    tagline: 'Maximum visibility and enterprise features.',
    price: 999,
    period: '/ month',
    highlights: [
      { icon: 'check', text: 'Business mini website', strongText: '(Included)' },
      { icon: 'check', text: 'Google Rating (Included)', strong: true },
      { icon: 'check', text: 'Higher service offerings (75)' },
      { icon: 'check', text: 'Priority support' },
    ],
  },
];

export const PLAN_FEATURES: PlanFeatureRow[] = [
  {
    label: 'Business profile',
    icon: 'description',
    values: { free: AVAILABLE, growth: AVAILABLE, premium: AVAILABLE },
  },
  {
    label: 'Service offerings',
    icon: 'layers',
    values: { free: limit(6, true), growth: limit(18, true), premium: limit(75, true) },
  },
  {
    label: 'Business gallery',
    icon: 'image',
    values: { free: limit(3), growth: limit(25), premium: limit(50) },
  },
  {
    label: 'Business analytics',
    icon: 'bar_chart',
    values: { free: level('Basic'), growth: level('Advanced'), premium: level('Advanced') },
  },
  {
    label: 'Lead management',
    icon: 'group',
    values: { free: level('Basic'), growth: level('Advanced'), premium: level('Advanced') },
  },
  {
    label: 'Business mini website',
    icon: 'desktop_windows',
    values: { free: FREE_MONTH, growth: INCLUDED, premium: INCLUDED },
  },
  {
    label: 'Google Rating',
    icon: 'google',
    highlight: true,
    values: { free: FREE_MONTH, growth: INCLUDED, premium: INCLUDED },
  },
];
