'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type Pack = { id: string; name: string; credits: number; price_pence: number };
type Msg = { id: string; to_phone: string; body: string; segments: number; status: string; created_at: string };
type Led = { id: string; delta: number; reason: string; created_at: string };
const gbp = (p: number) => `£${(p / 100).toFixed(2)}`;
const perText = (p: Pack) => `${(p.price_pence / p.credits).toFixed(1)}p a text`;
const REASON: Record<string, string> = { purchase: 'Bought credits', send: 'Text sent', refund: 'Refund: text failed', grant: 'Added by Homeverb' };
const mask = (n: string) => n.replace(/^(\+44\d{2})\d{5}(\d{3})$/, '$1•••••$2');

export function SmsManager({ agencyId, balance, lowAt, packs, messages, ledger, paid }: { agencyId: string; balance: number; lowAt: number; packs: Pack[]; messages: Msg[]; ledger: Led[]; paid: boolean }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const buy = async (p: Pack) => {
    setBusy(p.id); setErr('');
    const { data, error } = await createSupabaseBrowserClient().functions.invoke('homeverb-sms-checkout', { body: { agencyId, packId: p.id } });
    setBusy(null);
    if (data?.url) { window.location.href = data.url; return; }
    let code = data?.error;
    if (!code && error && (error as any).context?.json) { try { code = (await (error as any).context.json()).error; } catch {} }
    setErr(code === 'not_configured' ? 'Card payments are not switched on yet. Please check back soon.' : 'Could not start the payment. Please try again.');
  };
  return (
    <div className="space-y-8">
      {paid && <p role="status" className="rounded-[3px] border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">Thank you. Your credits are added as soon as the card payment is confirmed, which usually takes a few seconds. Refresh this page if the balance has not changed.</p>}
      <section aria-label="Balance" className="flex flex-wrap items-end justify-between gap-4 border-b pb-6 ag-rule">
        <div>
          <p className="text-sm text-slate-500">Credits left</p>
          <p className="ag-display text-5xl font-semibold tabular-nums text-slate-900">{balance}</p>
          {balance <= lowAt && <p className="mt-1 text-sm font-semibold text-amber-800">{balance === 0 ? 'You have no credits, so texts cannot be sent.' : 'Running low. Top up so a late-running text can always go out.'}</p>}
        </div>
        <p className="max-w-sm text-sm text-slate-600">One credit sends one text of up to 160 characters. Longer texts use more. If a text fails to send, the credits come straight back.</p>
      </section>
      <section aria-label="Buy credits">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Buy credits</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {packs.map((p) => (
            <li key={p.id} className="flex flex-col justify-between rounded-[3px] border border-slate-200 bg-white p-4">
              <div>
                <p className="text-sm font-semibold text-slate-700">{p.name}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{p.credits} <span className="text-sm font-normal text-slate-500">credits</span></p>
                <p className="text-sm text-slate-600">{gbp(p.price_pence)} · {perText(p)}</p>
              </div>
              <button type="button" disabled={busy !== null} onClick={() => buy(p)} className="mt-4 rounded-[3px] bg-[#124E50] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy === p.id ? 'Opening payment…' : `Buy for ${gbp(p.price_pence)}`}</button>
            </li>
          ))}
        </ul>
        {packs.length === 0 && <p className="text-sm text-slate-500">No credit packs are on sale right now.</p>}
        {err && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{err}</p>}
      </section>
      <section aria-label="Texts sent">
        <h2 className="mb-2 text-lg font-semibold text-slate-900">Texts sent</h2>
        {messages.length === 0 ? <p className="text-sm text-slate-500">Nothing sent yet. Open a viewing in the calendar and choose &ldquo;Running late&rdquo; to text a visitor.</p> : (
          <ul className="divide-y divide-slate-200 rounded-[3px] border border-slate-200 bg-white text-sm">
            {messages.map((m) => (
              <li key={m.id} className="flex flex-wrap items-start gap-x-3 gap-y-1 px-3 py-2.5">
                <span className="w-32 shrink-0 text-xs text-slate-500">{new Date(m.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                <span className="min-w-0 flex-1"><span className="block text-slate-800">{m.body}</span><span className="text-xs text-slate-500">{mask(m.to_phone)} · {m.segments} credit{m.segments === 1 ? '' : 's'}</span></span>
                <span className={`rounded-[3px] px-1.5 py-0.5 text-[11px] font-semibold ${m.status === 'sent' ? 'bg-emerald-100 text-emerald-900' : m.status === 'failed' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'}`}>{m.status === 'sent' ? 'Sent' : m.status === 'failed' ? 'Failed, refunded' : 'Sending'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-label="Credit history">
        <h2 className="mb-2 text-lg font-semibold text-slate-900">Credit history</h2>
        {ledger.length === 0 ? <p className="text-sm text-slate-500">No credit movements yet.</p> : (
          <ul className="divide-y divide-slate-200 rounded-[3px] border border-slate-200 bg-white text-sm">
            {ledger.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-3 py-2">
                <span className="w-32 shrink-0 text-xs text-slate-500">{new Date(l.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                <span className="flex-1">{REASON[l.reason] || l.reason}</span>
                <b className={`tabular-nums ${l.delta > 0 ? 'text-emerald-800' : 'text-slate-700'}`}>{l.delta > 0 ? '+' : ''}{l.delta}</b>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
