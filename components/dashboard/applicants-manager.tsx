'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SlideOut, useNewLook } from '@/components/agents/slide-out';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type A = { id: string; kind: string; name: string; email: string | null; phone: string | null; min_price: number | null; max_price: number | null; min_beds: number | null; areas: string | null; notes: string | null; status: string; last_contacted_at: string | null };
const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-2.5 py-2 text-sm';
const gbp = (n: number | null) => (n == null ? '' : `£${n.toLocaleString('en-GB')}`);
const num = (s: string) => (s.trim() === '' ? null : Math.max(0, Math.round(Number(s))) || 0);
const blank = { kind: 'buyer', name: '', email: '', phone: '', min_price: '', max_price: '', min_beds: '', areas: '', notes: '' };

export function ApplicantsManager({ agencyId }: { agencyId: string }) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [rows, setRows] = useState<A[] | null>(null);
  const [f, setF] = useState(blank);
  const [kind, setKind] = useState('all');
  const [q, setQ] = useState('');
  const [showPaused, setShowPaused] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const look = useNewLook();
  const [sel, setSel] = useState<A | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await sb.from('applicants').select('id, kind, name, email, phone, min_price, max_price, min_beds, areas, notes, status, last_contacted_at').eq('agency_id', agencyId).order('created_at', { ascending: false }).limit(2000);
    if (error) return setErr('Could not load your applicants. Refresh to try again.');
    setRows((data as A[]) || []);
  }, [sb, agencyId]);
  useEffect(() => { load(); }, [load]);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    const lo = num(f.min_price), hi = num(f.max_price);
    if (lo != null && hi != null && lo > hi) return setErr('The lowest price is higher than the highest price.');
    setBusy(true); setErr('');
    const { error } = await sb.from('applicants').insert({ agency_id: agencyId, kind: f.kind, name: f.name.trim(), email: f.email.trim() || null, phone: f.phone.trim() || null, min_price: lo, max_price: hi, min_beds: num(f.min_beds), areas: f.areas.trim() || null, notes: f.notes.trim() || null });
    setBusy(false);
    if (error) return setErr('That did not save. Please check the details and try again.');
    setF({ ...blank, kind: f.kind }); setNewOpen(false); load();
  };
  const setStatus = async (a: A, status: string) => {
    setRows((l) => (l || []).map((x) => (x.id === a.id ? { ...x, status } : x)));
    const { error } = await sb.from('applicants').update({ status }).eq('id', a.id);
    if (error) { setErr('That did not save.'); load(); }
  };
  const contacted = async (a: A) => {
    const now = new Date().toISOString();
    setRows((l) => (l || []).map((x) => (x.id === a.id ? { ...x, last_contacted_at: now } : x)));
    await sb.from('applicants').update({ last_contacted_at: now }).eq('id', a.id);
  };
  const remove = async (a: A) => {
    if (!confirm(`Delete ${a.name}?`)) return;
    setSel(null);
    setRows((l) => (l || []).filter((x) => x.id !== a.id));
    const { error } = await sb.from('applicants').delete().eq('id', a.id);
    if (error) { setErr('That did not delete.'); load(); }
  };
  const applicantInner = (a: A) => (
    <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="font-semibold text-slate-900">{a.name} <span className="ml-1 text-xs font-normal text-slate-500">{a.kind === 'tenant' ? 'Renting' : 'Buying'}{a.status !== 'active' ? `, ${a.status}` : ''}</span></p>
              <span className="flex flex-wrap items-center gap-3 text-sm">{a.email && <a href={`mailto:${a.email}`} onClick={() => contacted(a)} className="text-teal-800 underline-offset-4 hover:underline">{a.email}</a>}{a.phone && <a href={`tel:${a.phone}`} onClick={() => contacted(a)} className="text-teal-800 underline-offset-4 hover:underline">{a.phone}</a>}</span>
            </div>
            <p className="mt-1 text-sm text-slate-600">{[a.min_price != null || a.max_price != null ? `${a.min_price != null ? gbp(a.min_price) : 'Any'} to ${a.max_price != null ? gbp(a.max_price) : 'any'}${a.kind === 'tenant' ? ' pcm' : ''}` : null, a.min_beds != null ? `${a.min_beds}+ beds` : null, a.areas || null].filter(Boolean).join(' · ') || 'No requirements added'}</p>
            {a.notes && <p className="mt-1 text-xs text-slate-500">{a.notes}</p>}
            <p className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
              <span>{a.last_contacted_at ? `Last contacted ${new Date(a.last_contacted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'Not contacted yet'}</span>
              <button type="button" onClick={() => contacted(a)} className="underline">Mark contacted</button>
              {a.status === 'active' ? <button type="button" onClick={() => setStatus(a, 'paused')} className="underline">Pause</button> : <button type="button" onClick={() => setStatus(a, 'active')} className="underline">Make active</button>}
              {a.status !== 'done' && <button type="button" onClick={() => setStatus(a, 'done')} className="underline">Done (moved or found a home)</button>}
              <button type="button" onClick={() => remove(a)} className="underline">Delete</button>
            </p>
    </>
  );
  const t = q.trim().toLowerCase();
  const applicantForm = (
      <form onSubmit={add} className="mb-8 grid gap-3 border-y py-4 ag-rule sm:grid-cols-6">
        <label className="text-xs text-slate-600">Looking to<select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} className={`${field} mt-1`}><option value="buyer">Buy</option><option value="tenant">Rent</option></select></label>
        <label className="text-xs text-slate-600 sm:col-span-2">Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} className={`${field} mt-1`} required /></label>
        <label className="text-xs text-slate-600">Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={200} className={`${field} mt-1`} /></label>
        <label className="text-xs text-slate-600">Phone<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={40} className={`${field} mt-1`} /></label>
        <label className="text-xs text-slate-600">Bedrooms (at least)<input type="number" min={0} max={20} value={f.min_beds} onChange={(e) => setF({ ...f, min_beds: e.target.value })} className={`${field} mt-1`} /></label>
        <label className="text-xs text-slate-600">{f.kind === 'tenant' ? 'Rent from (£ pcm)' : 'Price from (£)'}<input type="number" min={0} value={f.min_price} onChange={(e) => setF({ ...f, min_price: e.target.value })} className={`${field} mt-1`} /></label>
        <label className="text-xs text-slate-600">{f.kind === 'tenant' ? 'Rent up to (£ pcm)' : 'Price up to (£)'}<input type="number" min={0} value={f.max_price} onChange={(e) => setF({ ...f, max_price: e.target.value })} className={`${field} mt-1`} /></label>
        <label className="text-xs text-slate-600 sm:col-span-3">Areas (towns or postcode districts, separated by commas)<input value={f.areas} onChange={(e) => setF({ ...f, areas: e.target.value })} maxLength={300} placeholder="Newbury, RG14, RG20" className={`${field} mt-1`} /></label>
        <div className="flex items-end"><button type="submit" disabled={busy} className="ag-btn w-full px-4 py-2 text-sm">{busy ? 'Saving...' : 'Add applicant'}</button></div>
        <label className="text-xs text-slate-600 sm:col-span-6">Notes (optional)<input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} maxLength={2000} className={`${field} mt-1`} /></label>
      </form>
  );
  const shown = (rows || []).filter((a) => (showPaused ? true : a.status === 'active') && (kind === 'all' || a.kind === kind) && (!t || [a.name, a.email, a.areas, a.notes].some((v) => (v || '').toLowerCase().includes(t))));
  return (
    <div>
      {look ? (
        <div className="mb-4 print:hidden"><button type="button" className="hv-btn-blue" style={{ cursor: 'pointer' }} onClick={() => setNewOpen(true)}>+ New applicant</button></div>
      ) : applicantForm}
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, area or notes" aria-label="Search applicants" className="min-w-[14rem] flex-1 rounded-[3px] border border-slate-300 px-3 py-2 text-sm" />
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type" className="rounded-[3px] border border-slate-300 px-2.5 py-2 text-sm"><option value="all">Buyers and tenants</option><option value="buyer">Buyers</option><option value="tenant">Tenants</option></select>
        <label className="flex items-center gap-1.5 text-sm text-slate-600"><input type="checkbox" checked={showPaused} onChange={(e) => setShowPaused(e.target.checked)} /> Show paused and done</label>
      </div>
      {rows === null ? <p className="text-sm text-slate-500">Loading...</p> : shown.length === 0 ? <p className="text-sm text-slate-500">{rows.length === 0 ? 'No applicants yet. Add the people looking now. When a matching home is listed, the listing page shows who to tell.' : 'No applicants match that.'}</p> : (
        <ul>{shown.map((a) => (
          <li key={a.id} className={look ? '' : 'border-t py-3 ag-rule'}>
            {look ? (
              <button type="button" onClick={() => setSel(a)} aria-haspopup="dialog" className="hv-ofr">
                <b style={{ fontSize: 15 }}>{a.name}</b>
                <span>{a.kind === 'tenant' ? 'Renting' : 'Buying'}{a.status !== 'active' ? `, ${a.status}` : ''}<small>{[a.min_price != null || a.max_price != null ? `${a.min_price != null ? gbp(a.min_price) : 'Any'} to ${a.max_price != null ? gbp(a.max_price) : 'any'}${a.kind === 'tenant' ? ' pcm' : ''}` : null, a.min_beds != null ? `${a.min_beds}+ bed` : null, a.areas].filter(Boolean).join(' · ')}</small></span>
                <span className="hv-pill">{a.last_contacted_at ? `Contacted ${new Date(a.last_contacted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'Not contacted'}</span>
              </button>
            ) : applicantInner(a)}
          </li>))}</ul>
      )}
      {look && (<>
        <SlideOut open={!!sel} onClose={() => setSel(null)} title={sel?.name || ''} subtitle={sel ? `${sel.kind === 'tenant' ? 'Renting' : 'Buying'}${sel.status !== 'active' ? `, ${sel.status}` : ''}` : ''}
          footer={<a href="/dashboard/listings" className="hv-link">Find matching homes under Listings</a>}>
          {sel && <div className="hv-so-enq text-sm">{applicantInner(rows?.find((x) => x.id === sel.id) || sel)}</div>}
        </SlideOut>
        <SlideOut open={newOpen} onClose={() => setNewOpen(false)} title="New applicant" subtitle="Someone looking to buy or rent now">
          <div className="hv-so-form">{applicantForm}</div>
        </SlideOut>
      </>)}
    </div>
  );
}
