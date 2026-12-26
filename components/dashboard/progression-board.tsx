'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type Row = {
  property_id: string; label: string; stage: string; buyer_name: string | null; agreed_price: number | null; buyer_solicitor: string | null; seller_solicitor: string | null; chain_note: string | null;
  mortgage_offer: boolean; survey_done: boolean; searches_done: boolean; enquiries_answered: boolean; target_exchange: string | null; notes: string | null; stage_changed_at: string; updated_at: string;
};
const STAGES: [string, string][] = [['offer_accepted', 'Offer accepted'], ['sstc', 'Sold subject to contract'], ['progression', 'In progression'], ['exchanged', 'Exchanged'], ['completed', 'Completed'], ['fell_through', 'Fell through']];
const CHECKS: [keyof Row, string][] = [['mortgage_offer', 'Mortgage offer'], ['survey_done', 'Survey'], ['searches_done', 'Searches'], ['enquiries_answered', 'Enquiries answered']];
const STALE_DAYS = 7;
const days = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
const gbp = (n: number | null) => (n ? `£${n.toLocaleString('en-GB')}` : '');
const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-2 py-1.5 text-sm';

export function ProgressionBoard({ agencyId, rows: initial, options }: { agencyId: string; rows: Row[]; options: { id: string; label: string; price: number | null }[] }) {
  const router = useRouter();
  const sb = () => createSupabaseBrowserClient();
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [np, setNp] = useState(''); const [nb, setNb] = useState('');
  const [showClosed, setShowClosed] = useState(false);

  const patch = async (id: string, p: Partial<Row>, stageChanged = false) => {
    const now = new Date().toISOString();
    setRows((cur) => cur.map((r) => (r.property_id === id ? { ...r, ...p, updated_at: now, ...(stageChanged ? { stage_changed_at: now } : {}) } : r)));
    const { error } = await sb().from('sales_progress').update({ ...p, updated_at: now, ...(stageChanged ? { stage_changed_at: now } : {}) }).eq('property_id', id);
    if (error) { setErr('That did not save. Refresh and try again.'); router.refresh(); }
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const o = options.find((x) => x.id === np);
    if (!o) return;
    const { error } = await sb().from('sales_progress').insert({ property_id: o.id, agency_id: agencyId, buyer_name: nb.trim() || null, agreed_price: o.price || null });
    if (error) return setErr('Could not start tracking that sale.');
    setNp(''); setNb(''); router.refresh();
  };
  const remove = async (id: string) => {
    if (!confirm('Stop tracking this sale? Its notes and ticks will be deleted.')) return;
    const { error } = await sb().from('sales_progress').delete().eq('property_id', id);
    if (error) return setErr('Could not remove it.');
    setRows((c) => c.filter((r) => r.property_id !== id));
  };

  const live = rows.filter((r) => !['completed', 'fell_through'].includes(r.stage));
  const closed = rows.filter((r) => ['completed', 'fell_through'].includes(r.stage));
  const stalled = useMemo(() => live.filter((r) => r.stage !== 'exchanged' && days(r.updated_at) >= STALE_DAYS), [live]);
  const late = (r: Row) => r.target_exchange && r.stage !== 'exchanged' && new Date(r.target_exchange) < new Date(new Date().toDateString());

  const card = (r: Row) => {
    const done = CHECKS.filter(([k]) => r[k]).length;
    const quiet = !['exchanged', 'completed', 'fell_through'].includes(r.stage) && days(r.updated_at) >= STALE_DAYS;
    const isOpen = open === r.property_id;
    return (
      <li key={r.property_id} className="rounded-[3px] border border-slate-200 bg-white p-3 text-sm">
        <button type="button" onClick={() => setOpen(isOpen ? null : r.property_id)} aria-expanded={isOpen} className="block w-full text-left">
          <b className="block text-slate-900">{r.label}</b>
          <span className="text-xs text-slate-600">{r.buyer_name || 'Buyer not added'}{r.agreed_price ? ` · ${gbp(r.agreed_price)}` : ''}</span>
          <span className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="rounded-[3px] bg-slate-100 px-1.5 py-0.5 text-slate-700">{done} of 4 done</span>
            <span className="rounded-[3px] bg-slate-100 px-1.5 py-0.5 text-slate-700">{days(r.stage_changed_at)}d in this stage</span>
            {quiet && <span className="rounded-[3px] bg-red-100 px-1.5 py-0.5 text-red-800">No update for {days(r.updated_at)} days</span>}
            {late(r) && <span className="rounded-[3px] bg-amber-100 px-1.5 py-0.5 text-amber-900">Past target exchange date</span>}
          </span>
        </button>
        {isOpen && (
          <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
            <p className="text-xs"><Link href={`/dashboard/progression/${r.property_id}`} className="font-semibold text-teal-700 hover:underline">View sale timeline</Link></p>
            <label className="block text-xs font-semibold text-slate-600">Stage
              <select className={`${field} mt-1`} value={r.stage} onChange={(e) => patch(r.property_id, { stage: e.target.value }, true)}>{STAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-slate-600">Buyer<input className={`${field} mt-1`} defaultValue={r.buyer_name || ''} onBlur={(e) => patch(r.property_id, { buyer_name: e.target.value.trim() || null })} /></label>
              <label className="text-xs font-semibold text-slate-600">Agreed price (£)<input className={`${field} mt-1`} inputMode="numeric" defaultValue={r.agreed_price ?? ''} onBlur={(e) => patch(r.property_id, { agreed_price: parseInt(e.target.value.replace(/\D/g, ''), 10) || null })} /></label>
              <label className="text-xs font-semibold text-slate-600">Buyer&apos;s solicitor<input className={`${field} mt-1`} defaultValue={r.buyer_solicitor || ''} onBlur={(e) => patch(r.property_id, { buyer_solicitor: e.target.value.trim() || null })} /></label>
              <label className="text-xs font-semibold text-slate-600">Seller&apos;s solicitor<input className={`${field} mt-1`} defaultValue={r.seller_solicitor || ''} onBlur={(e) => patch(r.property_id, { seller_solicitor: e.target.value.trim() || null })} /></label>
            </div>
            <fieldset className="grid grid-cols-2 gap-1"><legend className="mb-1 text-xs font-semibold text-slate-600">Progress</legend>
              {CHECKS.map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!r[k]} onChange={(e) => patch(r.property_id, { [k]: e.target.checked } as any)} className="accent-[#124E50]" />{l}</label>)}
            </fieldset>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-slate-600">Target exchange<input type="date" className={`${field} mt-1`} defaultValue={r.target_exchange || ''} onBlur={(e) => patch(r.property_id, { target_exchange: e.target.value || null })} /></label>
              <label className="text-xs font-semibold text-slate-600">Chain<input className={`${field} mt-1`} placeholder="e.g. buyer is chain-free" defaultValue={r.chain_note || ''} onBlur={(e) => patch(r.property_id, { chain_note: e.target.value.trim() || null })} /></label>
            </div>
            <label className="block text-xs font-semibold text-slate-600">Notes<textarea rows={2} className={`${field} mt-1`} defaultValue={r.notes || ''} onBlur={(e) => patch(r.property_id, { notes: e.target.value.trim() || null })} /></label>
            <div className="flex justify-between text-xs"><span className="text-slate-500">Saves as you go. Last change {days(r.updated_at) === 0 ? 'today' : `${days(r.updated_at)} days ago`}.</span><button type="button" className="font-semibold text-red-700 underline" onClick={() => remove(r.property_id)}>Stop tracking</button></div>
          </div>
        )}
      </li>
    );
  };

  return (
    <div>
      <form onSubmit={add} className="mb-6 flex flex-wrap items-end gap-2 rounded-[3px] border border-slate-200 bg-white p-3" aria-label="Track a sale">
        <label className="min-w-[240px] flex-1 text-xs font-semibold text-slate-600">Property<select className={`${field} mt-1`} value={np} onChange={(e) => setNp(e.target.value)}><option value="">Choose a property to track…</option>{options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
        <label className="min-w-[180px] text-xs font-semibold text-slate-600">Buyer<input className={`${field} mt-1`} value={nb} onChange={(e) => setNb(e.target.value)} /></label>
        <button type="submit" disabled={!np} className="rounded-[3px] bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Start tracking</button>
      </form>
      {err && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{err}</p>}
      {stalled.length > 0 && <p className="mb-4 text-sm font-semibold text-red-800">{stalled.length} sale{stalled.length === 1 ? ' has' : 's have'} had no update for {STALE_DAYS} days or more. Chase the solicitors.</p>}
      {rows.length === 0 && <p className="rounded-[3px] border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">No sales tracked yet. Choose a property above, or mark an offer as accepted on the Offers page and it appears here.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STAGES.slice(0, 4).map(([v, l]) => {
          const list = live.filter((r) => r.stage === v);
          return (
            <section key={v} aria-label={l}>
              <h2 className="mb-2 text-sm font-semibold text-slate-800">{l} <span className="font-normal text-slate-500">({list.length})</span></h2>
              <ul className="space-y-2">{list.map(card)}{list.length === 0 && <li className="rounded-[3px] border border-dashed border-slate-300 p-3 text-xs text-slate-500">Nothing here</li>}</ul>
            </section>
          );
        })}
      </div>
      {closed.length > 0 && (
        <div className="mt-8">
          <button type="button" aria-expanded={showClosed} onClick={() => setShowClosed(!showClosed)} className="text-sm font-semibold text-slate-700 underline underline-offset-2">{showClosed ? 'Hide' : 'Show'} completed and fallen through ({closed.length})</button>
          {showClosed && <ul className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-4">{closed.map(card)}</ul>}
        </div>
      )}
    </div>
  );
}
