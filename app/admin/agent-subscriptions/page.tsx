export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { SettingsBox, AgencyRow, type BillingRow } from '@/components/admin/agent-billing-admin';

export const metadata = { title: 'Agent subscriptions', robots: { index: false } };

type Overview = { switch_on: boolean; price_id: string; tax_rate_id: string; free_months: string; agencies: BillingRow[] };

export default async function AdminAgentSubscriptionsPage() {
  const { supabase, user } = await requireAdmin();
  const { data, error } = await supabase.rpc('admin_agent_billing_overview');
  const o = (data as Overview | null) || null;
  const rows = o?.agencies || [];
  const missing = [
    ...(o && !o.price_id ? ['Stripe price id (Settings below)'] : []),
    ...(o && !o.tax_rate_id ? ['VAT tax rate id (optional but needed for VAT on invoices)'] : []),
    'STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in Supabase, Edge Functions, Secrets (cannot be checked from here)',
    'Bacs Direct Debit enabled in the Stripe account (Settings, Payment methods)',
    'Customer portal enabled in Stripe (Settings, Billing, Customer portal)',
    'Webhook events: checkout.session.completed, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted, invoice.payment_failed, invoice.paid, mandate.updated',
    'Edge functions homeverb-agency-billing and homeverb-stripe-webhook deployed from the repo',
  ];
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Agent subscriptions</h1>
        <p className="mb-4 mt-1 text-sm text-slate-600">Estate agencies set up a Bacs Direct Debit through Stripe. They pay nothing for the free period, then 255 GBP + VAT per branch per month. Feed upload unlocks once the subscription is trialing or active.</p>

        <div role="status" className="mb-6 border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950" style={{ borderRadius: 3 }}>
          <b>Test mode only.</b> Use Stripe test keys and a test price. Do not switch this on with live keys until the terms and Direct Debit wording have been reviewed by a solicitor. While the switch is {o?.switch_on ? <b>ON</b> : <b>off</b>}, {o?.switch_on ? 'agencies that are not grandfathered or granted access need a subscription to upload a feed.' : 'nothing is charged and no agency is locked out.'}
        </div>

        {error || !o ? (
          <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" style={{ borderRadius: 3 }}>The subscription database changes have not been applied yet, so this page has nothing to show. Apply the migration 20261229020000_agent_subscriptions.sql (Supabase, SQL editor, or the migration tool). Feed uploads are not affected.</div>
        ) : (
          <>
            <section className="mb-6 border border-slate-200 bg-white p-4" style={{ borderRadius: 3 }}>
              <h2 className="mb-2 text-base font-semibold text-slate-900">Still missing before it can go on</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
            </section>
            <section className="mb-6 border border-slate-200 bg-white p-4" style={{ borderRadius: 3 }}>
              <h2 className="mb-3 text-base font-semibold text-slate-900">Settings</h2>
              <SettingsBox switchOn={o.switch_on} priceId={o.price_id} taxRateId={o.tax_rate_id} freeMonths={o.free_months} />
            </section>
            <section className="border border-slate-200 bg-white" style={{ borderRadius: 3 }}>
              <h2 className="px-4 py-3 text-base font-semibold text-slate-900">Agencies with a login ({rows.length})</h2>
              <p className="px-4 pb-3 text-xs text-slate-500">Grandfathered agencies keep feed access whatever the switch says. Every agency that existed when this was built is ticked. Untick one to make it need a subscription once the switch is on.</p>
              <ul>{rows.map((r) => <AgencyRow key={r.agent_id} r={r} />)}</ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
