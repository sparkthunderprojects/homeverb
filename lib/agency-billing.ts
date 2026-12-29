/**
 * Agent subscriptions (Stripe, Bacs Direct Debit).
 * The switch is app_controls.agent_subscriptions_enabled and is OFF by default.
 * The database function homeverb.agency_feed_allowed() holds the real rule; decideFeedAccess() below is the same rule in code,
 * used for the unit checks in scripts/agent-billing-tests and to describe state on pages.
 */
export const FREE_MONTHS_DEFAULT = 6;
/** Dashboard and Admin only. Do not put this figure on public marketing pages (owner decision, 29 Dec 2026). */
export const PRICE_TEXT = '£255 + VAT per branch per month';

export type BillingState = {
  agent_id: string;
  switch_on: boolean;
  configured: boolean;
  allowed: boolean;
  reason: 'switch_off' | 'grandfathered' | 'granted' | 'subscribed' | 'subscription_required' | string;
  grandfathered: boolean;
  manual_grant: boolean;
  access_until: string | null;
  status: string;
  quantity: number | null;
  trial_end: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  mandate_status: string | null;
  has_customer: boolean;
  branches: number;
  free_until: string | null;
  can_manage: boolean;
};

export type AccessInput = {
  switchOn: boolean;
  grandfathered?: boolean;
  manualGrant?: boolean;
  accessUntil?: Date | null;
  status?: string | null;
  now?: Date;
};

/** Mirror of homeverb.agency_feed_allowed(). */
export function decideFeedAccess(i: AccessInput): { allowed: boolean; reason: string } {
  const now = i.now ?? new Date();
  if (!i.switchOn) return { allowed: true, reason: 'switch_off' };
  if (i.grandfathered) return { allowed: true, reason: 'grandfathered' };
  if (i.manualGrant && (!i.accessUntil || i.accessUntil > now)) return { allowed: true, reason: 'granted' };
  if (i.status === 'trialing' || i.status === 'active') return { allowed: true, reason: 'subscribed' };
  return { allowed: false, reason: 'subscription_required' };
}

/** Plain-English message sent back to the agency's software when a feed upload is refused (HTTP 402). */
export const FEED_LOCKED_MESSAGE =
  'This agency has not set up its Homeverb subscription yet, so the file was not imported. Nothing on Homeverb was changed. An owner or manager can set up the Direct Debit under Subscription in the agents dashboard, and uploads are accepted straight after.';

export const STATUS_LABEL: Record<string, string> = {
  none: 'Not set up',
  incomplete: 'Waiting for the Direct Debit to be confirmed',
  trialing: 'Free period (Direct Debit set up)',
  active: 'Active',
  past_due: 'Payment problem',
  unpaid: 'Payment problem',
  canceled: 'Cancelled',
  paused: 'Paused',
};

/** What the webhook and checkout messages show when Stripe is not set up. */
export const NOT_SWITCHED_ON = 'Subscriptions are not switched on yet.';
export const errorText = (code?: string): string => {
  switch (code) {
    case 'not_configured': return 'Subscriptions are not switched on yet. Please try again soon.';
    case 'switch_off': return 'Subscriptions are not switched on yet.';
    case 'no_price': return 'Subscriptions are not switched on yet. The price has not been set up.';
    case 'not_allowed': return 'Only an owner or manager of the agency can set up or manage the subscription.';
    case 'no_subscription': return 'There is no subscription to manage yet.';
    case 'already_subscribed': return 'This agency already has a subscription. Use Manage billing instead.';
    default: return 'Could not open the payment page. Please try again.';
  }
};

export const formatDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
