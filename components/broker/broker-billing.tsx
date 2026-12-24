'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type Plan = { id: string; name: string; description: string | null; price_pence: number; billing_interval: string };
const money = (p: number) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: p % 100 ? 2 : 0 })}`;

export function BrokerBilling({ brokerId, plans, hasSubscription }: { brokerId: string; plans: Plan[]; hasSubscription: boolean }) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const go = async (body: Record<string, unknown>, id: string) => {
    setBusy(id); setErr('');
    const { data, error } = await createSupabaseBrowserClient().functions.invoke('homeverb-broker-checkout', { body: { brokerId, ...body } });
    let code = (data as any)?.error as string | undefined;
    if (error && !code) { try { code = (await (error as any).context?.json?.())?.error; } catch { /* ignore */ } }
    if (data?.url) { window.location.href = data.url; return; }
    setErr(code === 'not_configured' ? 'Payments are not switched on yet. Please try again soon.' : code === 'no_subscription' ? 'There is no subscription to manage yet.' : 'Could not open the payment page. Please try again.');
    setBusy('');
  };
  return (
    <div className="mt-3">
      {hasSubscription && <button type="button" disabled={!!busy} onClick={() => go({ portal: true }, 'portal')} className="rounded-md border border-[#124E50] bg-white px-4 py-2 text-sm font-semibold text-[#124E50] disabled:opacity-60">{busy === 'portal' ? 'Opening…' : 'Manage or cancel billing'}</button>}
      {!hasSubscription && plans.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {plans.map((p) => (
            <li key={p.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <b className="block text-slate-900">{p.name}</b>
              <span className="text-lg font-semibold text-slate-900">{money(p.price_pence)}</span><span className="text-sm text-slate-600"> per {p.billing_interval}</span>
              {p.description && <p className="mt-1 text-sm text-slate-600">{p.description}</p>}
              <button type="button" disabled={!!busy} onClick={() => go({ planId: p.id }, p.id)} className="mt-3 rounded-md bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy === p.id ? 'Opening…' : 'Subscribe'}</button>
            </li>
          ))}
        </ul>
      )}
      {err && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{err}</p>}
    </div>
  );
}
