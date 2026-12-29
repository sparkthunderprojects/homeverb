import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });

// An estate agency sets up its Direct Debit subscription (Stripe Checkout, Bacs Direct Debit), or opens Stripe's page to manage it.
// Access to the property feed changes only when Stripe's webhook says so (see homeverb-stripe-webhook).
// Test mode only: the Stripe key in the secrets decides which mode this is. Nothing here runs unless the Admin switch is on.
// Free period: counts from the agency's sign-up date (or the date an admin set), 6 months by default. If that date has already passed, billing starts at once.
Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'bad_request' }, 405);
  let b: any;
  try { b = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const { agentId, portal } = b || {};
  if (typeof agentId !== 'string') return json({ error: 'bad_request' }, 400);

  const url = Deno.env.get('SUPABASE_URL')!;
  const sb = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { db: { schema: 'homeverb' }, auth: { persistSession: false }, global: { headers: { Authorization: req.headers.get('Authorization') || '' } } });
  const { data: info } = await sb.rpc('agency_checkout_info', { p_agent: agentId });
  if (!info) return json({ error: 'not_allowed' }, 403);
  if (!info.switch_on) return json({ error: 'switch_off' }, 409);

  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) return json({ error: 'not_configured' }, 501);

  const origin = req.headers.get('origin') || '';
  const site = /^https:\/\/([a-z0-9-]+\.)?homeverb\.co\.uk$/.test(origin) ? origin : 'https://agents.homeverb.co.uk';
  const stripe = (path: string, f: URLSearchParams) => fetch(`https://api.stripe.com/v1/${path}`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' }, body: f });

  if (portal) {
    if (!info.customer) return json({ error: 'no_subscription' }, 404);
    const r = await stripe('billing_portal/sessions', new URLSearchParams({ customer: info.customer, return_url: `${site}/dashboard/subscription` }));
    const s = await r.json().catch(() => ({}));
    if (!r.ok || !s.url) return json({ error: 'portal_failed' }, 502);
    return json({ url: s.url });
  }

  if (!info.price_id) return json({ error: 'no_price' }, 409);
  if (['trialing', 'active', 'past_due'].includes(info.status)) return json({ error: 'already_subscribed' }, 409);

  const f = new URLSearchParams({
    mode: 'subscription', client_reference_id: agentId,
    'payment_method_types[0]': 'bacs_debit',
    'line_items[0][price]': info.price_id, 'line_items[0][quantity]': String(info.quantity || 1),
    'metadata[agency_id]': agentId, 'subscription_data[metadata][agency_id]': agentId,
    success_url: `${site}/dashboard/subscription?subscribed=1`, cancel_url: `${site}/dashboard/subscription`,
  });
  if (info.tax_rate_id) f.set('line_items[0][tax_rates][0]', info.tax_rate_id);
  // Free period: trial ends on the free-until date. Stripe needs a date in the future; if it has passed, billing simply starts.
  const end = info.free_until ? Math.floor(new Date(info.free_until).getTime() / 1000) : 0;
  if (end > Math.floor(Date.now() / 1000) + 3600) f.set('subscription_data[trial_end]', String(end));
  if (info.customer) f.set('customer', info.customer); else if (info.email) f.set('customer_email', info.email);
  const r = await stripe('checkout/sessions', f);
  const s = await r.json().catch(() => ({}));
  if (!r.ok || !s.url) return json({ error: 'checkout_failed' }, 502);
  return json({ url: s.url });
});
