export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { SubscriptionActions } from '@/components/dashboard/subscription-actions';
import { PRICE_TEXT, STATUS_LABEL, formatDate, type BillingState } from '@/lib/agency-billing';

export const metadata = { title: 'Subscription', robots: { index: false } };

export default async function SubscriptionPage({ searchParams }: { searchParams: { subscribed?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data } = await supabase.rpc('my_agency_billing');
  const b = (data as BillingState | null) || null;
  const on = !!b?.switch_on;
  const subscribed = b && ['trialing', 'active'].includes(b.status);
  const branches = b?.branches ?? 1;

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <div className="hv-sub mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Subscription</h1>
        <p className="mt-1 text-sm text-slate-600">How your agency pays for Homeverb, and how to set up or change the Direct Debit.</p>

        {b && (
          <div className="hv-sub-hero" aria-hidden="false">
            <p className="hv-eyebrow"><i style={{ background: subscribed ? '#34C759' : '#FF9500' }} />Your agency</p>
            <p className="hv-big-text" style={{ fontSize: '2.2rem', letterSpacing: '-0.03em' }}>{subscribed ? (STATUS_LABEL[b.status] || b.status) : on ? 'Not set up' : 'Free for now'}</p>
            <p className="hv-muted">{b.allowed ? 'Property feed uploads are accepted.' : 'Property feed uploads are paused until the Direct Debit is set up.'}</p>
            <ul className="hv-facts">
              <li><span>Branches</span><b>{b.quantity ?? branches}</b></li>
              <li><span>Free period ends</span><b>{formatDate(b.trial_end || b.free_until) || 'Not known'}</b></li>
              <li><span>After that</span><b>{PRICE_TEXT}</b></li>
              <li><span>Cancel</span><b>Any time</b></li>
            </ul>
          </div>
        )}

        {searchParams.subscribed && (
          <div role="status" className="mt-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" style={{ borderRadius: 3 }}>
            Thank you. Your Direct Debit details have been sent to Stripe. This page updates as soon as Stripe confirms them, which can take a few minutes.
          </div>
        )}

        {!on && (
          <div className="mt-4 border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700" style={{ borderRadius: 3 }}>
            <p className="font-semibold text-slate-900">Subscriptions are not switched on yet.</p>
            <p className="mt-0.5">Nothing is charged and your property feed works as normal. This page shows what will apply when subscriptions start.</p>
          </div>
        )}

        <section className="hv-sub-now mt-6 border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}>
          <h2 className="text-base font-semibold text-slate-900">Your agency now</h2>
          {b ? (
            <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Subscription</dt><dd className="mt-0.5 text-slate-900">{STATUS_LABEL[b.status] || b.status}</dd></div>
              <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Property feed</dt><dd className="mt-0.5 text-slate-900">{b.allowed ? 'Uploads are accepted' : 'Uploads are paused until the Direct Debit is set up'}</dd></div>
              <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Branches counted</dt><dd className="mt-0.5 text-slate-900">{b.quantity ?? branches}</dd></div>
              <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Free period ends</dt><dd className="mt-0.5 text-slate-900">{formatDate(b.trial_end || b.free_until) || 'Not known'}</dd></div>
              {b.current_period_end && <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Current period ends</dt><dd className="mt-0.5 text-slate-900">{formatDate(b.current_period_end)}{b.cancel_at_period_end ? ' (then it stops)' : ''}</dd></div>}
              {b.mandate_status && <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Direct Debit instruction</dt><dd className="mt-0.5 text-slate-900">{b.mandate_status === 'active' ? 'Active' : b.mandate_status === 'inactive' ? 'Not active. Open Manage billing to set it up again.' : 'Waiting for confirmation'}</dd></div>}
              {b.status === 'past_due' && <div className="sm:col-span-2 text-red-700">The last payment did not go through. Open Manage billing to check your details.</div>}
              {b.grandfathered && <div className="sm:col-span-2 text-slate-700">Your agency was on Homeverb before subscriptions began, so your feed access does not depend on a subscription for now. We will tell you before that changes.</div>}
              {b.manual_grant && <div className="sm:col-span-2 text-slate-700">The Homeverb team has given your agency feed access{b.access_until ? ` until ${formatDate(b.access_until)}` : ''}.</div>}
            </dl>
          ) : <p className="mt-2 text-sm text-slate-600">Your subscription details could not be loaded. Please try again.</p>}
          {b && (
            <div className="hv-sub-act mt-4">
              <SubscriptionActions agentId={b.agent_id} hasCustomer={b.has_customer} canSubscribe={on && !subscribed && b.status !== 'past_due'} canManage={b.can_manage} embedded />
              {on && !b.configured && <p className="mt-2 text-xs text-slate-500">The Direct Debit page is not ready yet. Please try again soon.</p>}
            </div>
          )}
        </section>

        <section className="mt-6 border border-slate-200 bg-white p-5 text-sm text-slate-700" style={{ borderRadius: 3 }}>
          <h2 className="text-base font-semibold text-slate-900">What it costs</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>The first 6 months are free, counted from the day your agency signed up. You set up the Direct Debit now and nothing is taken during the free period.</li>
            <li>After that it is {PRICE_TEXT}. VAT is added at the current rate.</li>
            <li>The quantity is the number of branches. Your agency has {branches} branch{branches === 1 ? '' : 'es'} on Homeverb today. If the number changes, tell us and the quantity can be updated in Manage billing.</li>
            <li>You can cancel at any time in Manage billing. Cancelling stops future payments; payments already taken are not refunded by cancelling.</li>
          </ul>
          <h2 className="mt-5 text-base font-semibold text-slate-900">What is included</h2>
          <p className="mt-1">Your agency page, your listings on Homeverb, enquiries and viewings, the agents dashboard, and uploading your property feed (BLM) so listings arrive automatically. Uploading the feed is unlocked once the Direct Debit is set up.</p>
          <h2 className="mt-5 text-base font-semibold text-slate-900">How Direct Debit works</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>You enter your bank details on Stripe&apos;s secure page, not on Homeverb. Homeverb never sees your account number.</li>
            <li>This sets up a Direct Debit instruction (a mandate) with your bank, through Stripe, using Bacs. Stripe sends you confirmation by email, usually within a few working days.</li>
            <li>Payments are taken automatically when they fall due, once the free period has ended.</li>
            <li>Stripe shows the Direct Debit Guarantee and the exact notice period on its page when you set it up. Read it there; it is the wording that applies.</li>
            <li>To change bank details, change the number of branches or cancel, use Manage billing. It opens Stripe&apos;s billing page.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
