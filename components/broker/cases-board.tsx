'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { CASE_STAGES, DOCS, WAITING, caseToReferral, daysSince, fmtDate, gbp } from '@/lib/broker-ws';

export type Case = Record<string, any>;
const field = 'w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm';
const tag = 'rounded-[3px] px-1.5 py-0.5 text-[11px] font-semibold';

export function CasesBoard({ brokerId, cases: initial, advisers }: { brokerId: string; cases: Case[]; advisers: { id: string; full_name: string }[] }) {
  const router = useRouter();
  const sb = () => createSupabaseBrowserClient();
  const [rows, setRows] = useState<Case[]>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [showLost, setShowLost] = useState(false);
  const [f, setF] = useState({ name: '', email: '', phone: '', address: '', price: '', loan: '' });
  const num = (v: string) => parseInt(v.replace(/\D/g, ''), 10) || null;

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    const { data, error } = await sb().from('broker_cases').insert({ broker_id: brokerId, client_name: f.name.trim(), client_email: f.email.trim() || null, client_phone: f.phone.trim() || null, property_address: f.address.trim() || null, purchase_price: num(f.price), loan_amount: num(f.loan) }).select('*').single();
    if (error || !data) return setErr('Could not add that case.');
    setRows([data, ...rows]); setF({ name: '', email: '', phone: '', address: '', price: '', loan: '' }); setErr('');
  };
  const patch = async (c: Case, p: Record<string, any>) => {
    const now = new Date().toISOString();
    const full: Record<string, any> = { ...p, updated_at: now };
    if ('stage' in p) full.stage_changed_at = now;
    if ('waiting_on' in p) full.waiting_since = p.waiting_on === 'none' ? null : now;
    setRows((cur) => cur.map((r) => (r.id === c.id ? { ...r, ...full } : r)));
    const { error } = await sb().from('broker_cases').update(full).eq('id', c.id);
    if (error) { setErr('That did not save. Refresh and try again.'); router.refresh(); return; }
    if ('stage' in p && c.referral_id) await sb().from('broker_referrals').update({ stage: caseToReferral(p.stage), stage_updated_at: now }).eq('id', c.referral_id);
  };
  const remove = async (c: Case) => {
    if (!confirm(`Delete the case for ${c.client_name}? This cannot be undone.`)) return;
    const { error } = await sb().from('broker_cases').delete().eq('id', c.id);
    if (error) return setErr('Could not delete it.');
    setRows((r) => r.filter((x) => x.id !== c.id));
  };

  const docsDone = (c: Case) => DOCS.filter(([k]) => c[k]).length;
  const flag = (c: Case) => {
    if (c.stage === 'completed' || c.stage === 'lost' || c.waiting_on === 'none' || !c.waiting_since) return null;
    const d = daysSince(c.waiting_since);
    const limit = c.waiting_on === 'client' ? 5 : 3;
    return { d, bad: d >= limit, who: c.waiting_on };
  };
  const card = (c: Case) => {
    const isOpen = open === c.id;
    const fl = flag(c);
    return (
      <li key={c.id} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
        <button type="button" onClick={() => setOpen(isOpen ? null : c.id)} aria-expanded={isOpen} className="block w-full text-left">
          <b className="block text-slate-900">{c.client_name}</b>
          <span className="text-xs text-slate-600">{[c.property_address, gbp(c.loan_amount) && `loan ${gbp(c.loan_amount)}`].filter(Boolean).join(' · ') || 'No property added'}</span>
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            <span className={`${tag} bg-slate-100 text-slate-700`}>{docsDone(c)} of 4 documents</span>
            {fl && <span className={`${tag} ${fl.bad ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'}`}>Waiting on {fl.who} {fl.d}d</span>}
            {c.offer_expires && c.stage === 'offer' && <span className={`${tag} bg-amber-100 text-amber-900`}>Offer expires {fmtDate(c.offer_expires)}</span>}
            {c.product_end_date && c.stage === 'completed' && <span className={`${tag} bg-slate-100 text-slate-700`}>Deal ends {fmtDate(c.product_end_date)}</span>}
          </span>
        </button>
        {isOpen && (
          <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
            <label className="block text-xs font-semibold text-slate-600">Stage<select className={`${field} mt-1`} value={c.stage} onChange={(e) => patch(c, { stage: e.target.value })}>{[...CASE_STAGES, ['lost', 'Lost']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <fieldset className="grid grid-cols-2 gap-1"><legend className="mb-1 text-xs font-semibold text-slate-600">Documents received (your own record)</legend>
              {DOCS.map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!c[k]} onChange={(e) => patch(c, { [k]: e.target.checked })} className="accent-[#124E50]" />{l}</label>)}
            </fieldset>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-slate-600">Waiting on<select className={`${field} mt-1`} value={c.waiting_on} onChange={(e) => patch(c, { waiting_on: e.target.value })}>{WAITING.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <label className="text-xs font-semibold text-slate-600">Lender<input className={`${field} mt-1`} defaultValue={c.lender || ''} onBlur={(e) => patch(c, { lender: e.target.value.trim() || null })} /></label>
              <label className="text-xs font-semibold text-slate-600">Target date<input type="date" className={`${field} mt-1`} defaultValue={c.target_date || ''} onBlur={(e) => patch(c, { target_date: e.target.value || null })} /></label>
              <label className="text-xs font-semibold text-slate-600">Offer expires<input type="date" className={`${field} mt-1`} defaultValue={c.offer_expires || ''} onBlur={(e) => patch(c, { offer_expires: e.target.value || null })} /></label>
              <label className="col-span-2 text-xs font-semibold text-slate-600">Deal end date (when their fixed rate or product ends)<input type="date" className={`${field} mt-1`} defaultValue={c.product_end_date || ''} onBlur={(e) => patch(c, { product_end_date: e.target.value || null })} /></label>
            </div>
            {advisers.length > 0 && <label className="block text-xs font-semibold text-slate-600">Adviser<select className={`${field} mt-1`} value={c.adviser_id || ''} onChange={(e) => patch(c, { adviser_id: e.target.value || null })}><option value="">Not assigned</option>{advisers.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}</select></label>}
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
              <span>{c.client_email || 'No email'}</span><span>{c.client_phone || 'No phone'}</span>
            </div>
            <label className="block text-xs font-semibold text-slate-600">Notes<textarea rows={2} className={`${field} mt-1`} defaultValue={c.notes || ''} onBlur={(e) => patch(c, { notes: e.target.value.trim() || null })} /></label>
            <div className="flex justify-between text-xs"><span className="text-slate-500">Saves as you go.</span><button type="button" className="font-semibold text-red-700 underline" onClick={() => remove(c)}>Delete case</button></div>
          </div>
        )}
      </li>
    );
  };

  const live = rows.filter((r) => r.stage !== 'lost');
  const lost = rows.filter((r) => r.stage === 'lost');
  const lending = live.filter((r) => r.stage !== 'completed').reduce((n, r) => n + (r.loan_amount || 0), 0);
  return (
    <div>
      <p className="mb-4 text-sm text-slate-600">{live.filter((r) => r.stage !== 'completed').length} open{lending ? ` · ${gbp(lending)} of lending in progress` : ''}</p>
      <form onSubmit={add} className="mb-6 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-6" aria-label="Add a case">
        <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Client name<input className={`${field} mt-1`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Email<input type="email" className={`${field} mt-1`} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Phone<input className={`${field} mt-1`} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Property<input className={`${field} mt-1`} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Price (£)<input inputMode="numeric" className={`${field} mt-1`} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Loan (£)<input inputMode="numeric" className={`${field} mt-1`} value={f.loan} onChange={(e) => setF({ ...f, loan: e.target.value })} /></label>
        <div className="flex items-end sm:col-span-4"><button type="submit" disabled={!f.name.trim()} className="rounded-md bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Add case</button></div>
      </form>
      {err && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{err}</p>}
      {rows.length === 0 && <p className="mb-4 rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">No cases yet. Add one above, or start one from a referral.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {CASE_STAGES.map(([v, l]) => {
          const list = live.filter((r) => r.stage === v);
          return (
            <section key={v} aria-label={l}>
              <h2 className="mb-2 text-sm font-semibold text-slate-800">{l} <span className="font-normal text-slate-500">({list.length})</span></h2>
              <ul className="space-y-2">{list.map(card)}{list.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-500">Nothing here</li>}</ul>
            </section>
          );
        })}
      </div>
      {lost.length > 0 && <div className="mt-8"><button type="button" aria-expanded={showLost} onClick={() => setShowLost(!showLost)} className="text-sm font-semibold text-slate-700 underline underline-offset-2">{showLost ? 'Hide' : 'Show'} lost cases ({lost.length})</button>{showLost && <ul className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-5">{lost.map(card)}</ul>}</div>}
      <p className="mt-8 max-w-3xl text-xs text-slate-500">Document ticks are your own record. Homeverb does not store ID or bank statements and does not give advice or judge suitability. Your firm&apos;s own compliance system stays the record.</p>
    </div>
  );
}
