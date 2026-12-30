// Unit-style checks for the feed gating rule. Run: node scripts/agent-billing-tests/gate.test.mjs
// Mirrors lib/agency-billing.ts decideFeedAccess() and the SQL function agency_feed_allowed(). Keep the three in step.
import assert from 'node:assert/strict';
function decide(i) {
  const now = i.now ?? new Date();
  if (!i.switchOn) return { allowed: true, reason: 'switch_off' };
  if (i.grandfathered) return { allowed: true, reason: 'grandfathered' };
  if (i.manualGrant && (!i.accessUntil || i.accessUntil > now)) return { allowed: true, reason: 'granted' };
  if (i.status === 'trialing' || i.status === 'active') return { allowed: true, reason: 'subscribed' };
  return { allowed: false, reason: 'subscription_required' };
}
const day = 86400000, now = new Date('2026-12-29T00:00:00Z');
const cases = [
  [{ switchOn: false }, true, 'switch_off'],
  [{ switchOn: false, status: 'canceled' }, true, 'switch_off'],
  [{ switchOn: true }, false, 'subscription_required'],
  [{ switchOn: true, status: 'none' }, false, 'subscription_required'],
  [{ switchOn: true, status: 'incomplete' }, false, 'subscription_required'],
  [{ switchOn: true, status: 'trialing' }, true, 'subscribed'],
  [{ switchOn: true, status: 'active' }, true, 'subscribed'],
  [{ switchOn: true, status: 'past_due' }, false, 'subscription_required'],
  [{ switchOn: true, status: 'canceled' }, false, 'subscription_required'],
  [{ switchOn: true, grandfathered: true, status: 'canceled' }, true, 'grandfathered'],
  [{ switchOn: true, manualGrant: true, accessUntil: null }, true, 'granted'],
  [{ switchOn: true, manualGrant: true, accessUntil: new Date(+now + day) }, true, 'granted'],
  [{ switchOn: true, manualGrant: true, accessUntil: new Date(+now - day) }, false, 'subscription_required'],
  [{ switchOn: true, manualGrant: false, accessUntil: new Date(+now + day) }, false, 'subscription_required'],
];
for (const [i, allowed, reason] of cases) {
  const r = decide({ ...i, now });
  assert.equal(r.allowed, allowed, JSON.stringify(i));
  assert.equal(r.reason, reason, JSON.stringify(i));
}
console.log(`${cases.length} gating cases passed`);
