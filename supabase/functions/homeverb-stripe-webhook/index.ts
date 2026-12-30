import { createClient } from 'npm:@supabase/supabase-js@2';

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (x) => x.toString(16).padStart(2, '0')).join('');
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const iso = (s?: number | null) => (s ? new Date(s * 1000).toISOString() : null);

// Stripe tells us about payments. We check Stripe's signature first.
// SMS credit packs: add the credits once. Broker subscriptions: set whether the firm is listed.
// Agency subscriptions (Bacs Direct Debit, added 29 Dec 2026): record the status in agency_subscriptions. Feed access follows it only when the Admin switch is on.
Deno.serve(async (req) => {
  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!secret) return new Response('not configured', { status: 501 });
  const raw = await req.text();
  const parts = Object.fromEntries((req.headers.get('stripe-signature') || '').split(',').map((p) => p.split('=') as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300 || !parts.v1) return new Response('bad signature', { status: 400 });
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${raw}`)));
  if (!same(expected, parts.v1)) return new Response('bad signature', { status: 400 });

  let ev: any;
  try { ev = JSON.parse(raw); } catch { return new Response('bad json', { status: 400 }); }
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { db: { schema: 'homeverb' }, auth: { persistSession: false } });
  const obj = ev.data?.object;
  const evAt = iso(ev.created);

  if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') {
    const s = obj;
    const orderId = s?.metadata?.order_id;
    if (orderId && s.payment_status === 'paid' && s.currency === 'gbp') {
      const { error } = await admin.rpc('sms_grant_order', { p_order: orderId, p_session: s.id, p_amount: s.amount_total });
      if (error) return new Response('grant failed', { status: 500 }); // Stripe will try again
    }
    const brokerId = s?.metadata?.broker_id;
    if (s?.mode === 'subscription' && brokerId && uuid.test(brokerId) && ['paid', 'no_payment_required'].includes(s.payment_status)) {
      const plan = s.metadata?.plan_id && uuid.test(s.metadata.plan_id) ? s.metadata.plan_id : null;
      const { error } = await admin.rpc('broker_apply_subscription', { p_broker: brokerId, p_stripe_status: 'active', p_customer: s.customer || null, p_subscription: s.subscription || null, p_plan: plan, p_period_end: null });
      if (error) return new Response('apply failed', { status: 500 });
    }
    // Agency subscription: only record the Stripe ids here. The status comes from customer.subscription.* events, so a Direct Debit
    // that is still being confirmed does not unlock the feed.
    const agencyId = s?.metadata?.agency_id;
    if (s?.mode === 'subscription' && agencyId && uuid.test(agencyId)) {
      const { error } = await admin.rpc('agency_apply_subscription', { p_agent: agencyId, p_status: null, p_customer: s.customer || null, p_subscription: s.subscription || null, p_quantity: null, p_trial_end: null, p_period_end: null, p_cancel_at_period_end: null, p_event: ev.type, p_event_created: evAt });
      if (error) return new Response('apply failed', { status: 500 });
    }
  }

  if (['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'].includes(ev.type)) {
    const brokerId = obj?.metadata?.broker_id;
    if (brokerId && uuid.test(brokerId) && ev.type !== 'customer.subscription.created') {
      const plan = obj.metadata?.plan_id && uuid.test(obj.metadata.plan_id) ? obj.metadata.plan_id : null;
      const end = obj.current_period_end ?? obj.items?.data?.[0]?.current_period_end;
      const { error } = await admin.rpc('broker_apply_subscription', {
        p_broker: brokerId, p_stripe_status: ev.type === 'customer.subscription.deleted' ? 'canceled' : obj.status,
        p_customer: obj.customer || null, p_subscription: obj.id || null, p_plan: plan, p_period_end: end ? new Date(end * 1000).toISOString() : null,
      });
      if (error) return new Response('apply failed', { status: 500 });
    }
    const agencyId = obj?.metadata?.agency_id;
    if (agencyId && uuid.test(agencyId)) {
      const end = obj.current_period_end ?? obj.items?.data?.[0]?.current_period_end;
      const { error } = await admin.rpc('agency_apply_subscription', {
        p_agent: agencyId, p_status: ev.type === 'customer.subscription.deleted' ? 'canceled' : obj.status,
        p_customer: obj.customer || null, p_subscription: obj.id || null, p_quantity: obj.items?.data?.[0]?.quantity ?? null,
        p_trial_end: iso(obj.trial_end), p_period_end: iso(end), p_cancel_at_period_end: !!obj.cancel_at_period_end, p_event: ev.type, p_event_created: evAt,
      });
      if (error) return new Response('apply failed', { status: 500 });
    }
  }

  // Failed Direct Debit payments and changes to the mandate (matched to the agency by Stripe customer).
  if (ev.type === 'invoice.payment_failed' && obj?.customer) {
    const { error } = await admin.rpc('agency_billing_event', { p_customer: obj.customer, p_kind: 'invoice_failed', p_event_created: evAt });
    if (error) return new Response('apply failed', { status: 500 });
  }
  if (ev.type === 'invoice.paid' && obj?.customer) {
    const { error } = await admin.rpc('agency_billing_event', { p_customer: obj.customer, p_kind: 'invoice_paid', p_event_created: evAt });
    if (error) return new Response('apply failed', { status: 500 });
  }
  if ((ev.type === 'mandate.updated') && obj?.payment_method && Deno.env.get('STRIPE_SECRET_KEY')) {
    // A mandate has no customer on it, so look the payment method up (best effort; a failure here must not make Stripe retry forever).
    try {
      const r = await fetch(`https://api.stripe.com/v1/payment_methods/${encodeURIComponent(obj.payment_method)}`, { headers: { Authorization: `Bearer ${Deno.env.get('STRIPE_SECRET_KEY')}` } });
      const pm = await r.json().catch(() => ({}));
      if (r.ok && pm.customer) {
        const kind = obj.status === 'active' ? 'mandate_active' : obj.status === 'inactive' ? 'mandate_inactive' : 'mandate_pending';
        await admin.rpc('agency_billing_event', { p_customer: pm.customer, p_kind: kind, p_event_created: evAt });
      }
    } catch { /* ignore */ }
  }
  return new Response('ok');
});
