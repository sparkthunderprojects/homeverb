'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { errorText } from '@/lib/agency-billing';
import { DirectDebitForm } from '@/components/dashboard/direct-debit-form';

/** Buttons for the Subscription page and the Property feed lock panel. Opens Stripe Checkout or the Stripe customer portal. */
export function SubscriptionActions({ agentId, hasCustomer, canSubscribe, canManage, embedded = false }: { agentId: string; hasCustomer: boolean; canSubscribe: boolean; canManage: boolean; embedded?: boolean }) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const go = async (portal: boolean) => {
    setBusy(portal ? 'portal' : 'checkout'); setErr('');
    const { data, error } = await createSupabaseBrowserClient().functions.invoke('homeverb-agency-billing', { body: { agentId, portal } });
    let code = (data as any)?.error as string | undefined;
    if (error && !code) { try { code = (await (error as any).context?.json?.())?.error; } catch { /* ignore */ } }
    if ((data as any)?.url) { window.location.href = (data as any).url; return; }
    setErr(errorText(code));
    setBusy('');
  };
  if (!canManage) return <p className="text-sm text-slate-600">Only an owner or manager of the agency can set up or manage the subscription.</p>;
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {canSubscribe && embedded && <DirectDebitForm agentId={agentId} />}
        {canSubscribe && !embedded && <button type="button" disabled={!!busy} onClick={() => go(false)} className="rounded-[3px] bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy === 'checkout' ? 'Opening…' : 'Set up Direct Debit'}</button>}
        {hasCustomer && <button type="button" disabled={!!busy} onClick={() => go(true)} className="rounded-[3px] border border-[#124E50] bg-white px-4 py-2 text-sm font-semibold text-[#124E50] disabled:opacity-60">{busy === 'portal' ? 'Opening…' : 'Manage billing or cancel'}</button>}
      </div>
      {err && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{err}</p>}
    </div>
  );
}
