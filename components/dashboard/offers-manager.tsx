'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Phone } from 'lucide-react';
import { SlideOut, useNewLook } from '@/components/agents/slide-out';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { MORTGAGES, POSITIONS, labelOf } from '@/lib/buyer-profile';

export type OfferRow = { id: string; property_id: string; name: string; email: string; phone: string | null; amount: number; buyer_position: string | null; mortgage_status: string | null; conditions: string | null; status: string; agent_note: string | null; created_at: string; response_deadline: string | null; propertyLabel: string; asking: number | null };
const STATUS = [['new', 'New'], ['passed_on', 'Passed to seller'], ['countered', 'Countered'], ['accepted', 'Accepted'], ['rejected', 'Refused'], ['withdrawn', 'Withdrawn']] as const;
const gbp = (n: number) => `£${n.toLocaleString('en-GB')}`;

export function OffersManager({ agencyId, rows, accepting }: { agencyId: string; rows: OfferRow[]; accepting: boolean }) {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [on, setOn] = useState(accepting);
  const sb = () => createSupabaseBrowserClient();

  const setStatus = async (id: string, status: string) => {
    const row = rows.find((r) => r.id === id);
    if (row && (status === 'passed_on' || status === 'accepted')) {
      // Soft check only: it asks, it never blocks. Your firm decides its own rules.
      const { data: chk } = await sb().from('aml_checks').select('id_seen, address_seen, funds_checked, aml_done').eq('role', 'buyer').ilike('client_email', row.email).limit(1);
      const c: any = chk?.[0];
      if (!c || !(c.id_seen && c.address_seen && c.funds_checked && c.aml_done)) {
        if (!confirm(`${row.name}'s ID and AML checklist is ${c ? 'not finished' : 'not started'}. Continue anyway?`)) { router.refresh(); return; }
      }
    }
    const { error } = await sb().from('offers').update({ status }).eq('id', id);
    if (error) return setErr('Could not update that offer.');
    if (row && status === 'accepted') {
      // Start tracking the sale. If it is already tracked, leave it alone.
      await sb().from('sales_progress').upsert({ property_id: row.property_id, agency_id: agencyId, buyer_name: row.name, agreed_price: row.amount }, { onConflict: 'property_id', ignoreDuplicates: true });
    }
    router.refresh();
  };
  const setDeadline = async (id: string, v: string) => {
    const { error } = await sb().from('offers').update({ response_deadline: v ? new Date(v).toISOString() : null }).eq('id', id);
    if (error) setErr('Could not save the reply-by time.');
  };
  const localInput = (iso: string | null) => { if (!iso) return ''; const d = new Date(iso); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
  const note = async (id: string, v: string) => { await sb().from('offers').update({ agent_note: v.trim() || null }).eq('id', id); };
  const flip = async () => {
    const { error } = await sb().from('agents').update({ accepts_online_offers: !on }).eq('id', agencyId);
    if (error) return setErr('Could not change that setting.');
    setOn(!on);
    router.refresh();
  };

  const look = useNewLook();
  const [sel, setSel] = useState<OfferRow | null>(null);
  const offerInner = (o: OfferRow, i: number, list: OfferRow[]) => (
    <>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p><span className="text-lg font-semibold tabular-nums text-slate-900">{gbp(o.amount)}</span>{i === 0 && list.length > 1 && <span className="ml-2 text-xs font-semibold text-emerald-700">Highest</span>}
                      {o.asking ? <span className="ml-2 text-xs text-slate-500">{o.amount >= o.asking ? `${(((o.amount / o.asking) - 1) * 100).toFixed(1)}% over` : `${((1 - o.amount / o.asking) * 100).toFixed(1)}% under`} asking</span> : null}</p>
                    <select value={o.status} onChange={(e) => setStatus(o.id, e.target.value)} aria-label="Offer status" className="rounded-[3px] border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700">
                      {STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <p className="mt-1 text-slate-800">{o.name} <span className="text-xs text-slate-500">· {new Date(o.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></p>
                  <p className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
                    {[labelOf(POSITIONS, o.buyer_position), labelOf(MORTGAGES, o.mortgage_status)].filter(Boolean).map((t) => <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5">{t}</span>)}
                  </p>
                  {o.conditions && <p className="mt-1 whitespace-pre-line text-slate-700">{o.conditions}</p>}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your offer on ${o.propertyLabel}`)}`} className="inline-flex items-center gap-1.5 rounded-[3px] ag-btn px-3 py-1.5 text-xs font-semibold"><Mail className="h-3.5 w-3.5" /> Reply</a>
                    {o.phone && <a href={`tel:${o.phone}`} className="inline-flex items-center gap-1.5 rounded-[3px] border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"><Phone className="h-3.5 w-3.5" /> {o.phone}</a>}
                  </div>
                  <label className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">Reply to the buyer by
                    <input type="datetime-local" defaultValue={localInput(o.response_deadline)} onBlur={(e) => setDeadline(o.id, e.target.value)} className="rounded-[3px] border border-slate-300 px-2 py-1 text-xs font-normal" />
                    <span className="font-normal text-slate-500">Shows on your calendar.</span>
                  </label>
                  <textarea defaultValue={o.agent_note || ''} onBlur={(e) => note(o.id, e.target.value)} rows={1} maxLength={500} placeholder="Private note" className="mt-2 w-full rounded-[3px] border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-600" />
    </>
  );

  // Group by property so the highest offer on each home is easy to see.
  const byProp = new Map<string, OfferRow[]>();
  rows.forEach((r) => byProp.set(r.property_id, [...(byProp.get(r.property_id) || []), r]));

  return (
    <div>
      <label className="mb-6 flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={on} onChange={flip} className="mt-0.5" />
        <span><span className="font-semibold text-slate-900">Accept offers through Homeverb.</span> Buyers see a &ldquo;Make an offer&rdquo; button on your sale listings. Untick to switch it off.</span>
      </label>
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      {rows.length === 0 && <p className="border-t pt-5 text-sm text-slate-500 ag-rule">No offers yet. They will appear here, and also in your enquiries pipeline under Offer.</p>}
      {Array.from(byProp.entries()).map(([pid, list]) => {
        const sorted = [...list].sort((a, b) => b.amount - a.amount);
        return (
          <section key={pid} className="mb-8 border-t pt-5 ag-rule">
            <h2 className="ag-display text-xl font-semibold text-slate-900">{list[0].propertyLabel}</h2>
            <p className="text-xs text-slate-500">{list[0].asking ? `Asking ${gbp(list[0].asking)} · ` : ''}{list.length} offer{list.length === 1 ? '' : 's'}</p>
            <ul className="mt-3 divide-y divide-slate-100">
              {sorted.map((o, i) => (
                <li key={o.id} className={look ? '' : 'py-3 text-sm'}>
                  {look ? (
                    <button type="button" onClick={() => setSel(o)} aria-haspopup="dialog" className="hv-ofr">
                      <b>{gbp(o.amount)}{i === 0 && list.length > 1 && <em className="hv-ofr-hi">Highest</em>}</b>
                      <span>{o.name}<small>{new Date(o.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></span>
                      <span className="hv-pill">{STATUS.find((x) => x[0] === o.status)?.[1] || o.status}</span>
                    </button>
                  ) : offerInner(o, i, list)}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {look && (
        <SlideOut open={!!sel} onClose={() => setSel(null)} title={sel ? gbp(sel.amount) : ''} subtitle={sel ? `${sel.name} · ${sel.propertyLabel}` : ''}
          badge={sel ? <div style={{ marginTop: 8 }}><span className="hv-pill">{STATUS.find((x) => x[0] === sel.status)?.[1] || sel.status}</span></div> : null}>
          {sel && (() => { const cur = rows.find((x) => x.id === sel.id) || sel; return <div className="hv-so-enq text-sm">{offerInner(cur, 0, [cur])}</div>; })()}
        </SlideOut>
      )}
    </div>
  );
}
