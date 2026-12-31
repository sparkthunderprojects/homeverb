'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SlideOut, useNewLook } from '@/components/agents/slide-out';
import { sendVisitorText } from '@/lib/sms-client';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { ViewingHoursForm } from '@/components/dashboard/viewing-hours-form';

export type ViewingRow = { id: string; visitor_name: string; visitor_phone: string | null; starts_at: string; status: string; notes: string | null; property_id: string | null; propertyLabel: string };
type Opt = { id: string; label: string };

const fmt = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const input = 'w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';

export function ViewingsManager({ agencyId, rows, properties, viewingHours, slotMinutes }: { agencyId: string; rows: ViewingRow[]; properties: Opt[]; viewingHours: Record<string, [string, string]> | null; slotMinutes: number }) {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const look = useNewLook();
  const [sel, setSel] = useState<ViewingRow | null>(null);
  const [late, setLate] = useState('15');
  const [soMsg, setSoMsg] = useState('');
  const sb = () => createSupabaseBrowserClient();

  const add = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr('');
    const f = new FormData(e.currentTarget);
    const when = String(f.get('when') || '');
    if (!when) return setErr('Choose a date and time.');
    setBusy(true);
    const { error } = await sb().from('viewings').insert({
      agency_id: agencyId,
      visitor_name: String(f.get('name') || '').trim(),
      visitor_phone: String(f.get('phone') || '').trim() || null,
      property_id: String(f.get('property') || '') || null,
      starts_at: new Date(when).toISOString(),
      notes: String(f.get('notes') || '').trim() || null,
    });
    setBusy(false);
    if (error) return setErr('Could not save the viewing. Please try again.');
    (e.target as HTMLFormElement).reset();
    router.refresh();
  };
  const setStatus = async (id: string, status: string) => {
    const { error } = await sb().from('viewings').update({ status }).eq('id', id);
    if (error) return setErr('Could not update that viewing.');
    setSel(null);
    router.refresh();
  };
  const sendLate = async (v: ViewingRow) => {
    if (!window.confirm(`Text ${v.visitor_name} to say you are about ${late} minutes late for the ${new Date(v.starts_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} viewing? This uses 1 SMS credit.`)) return;
    setSoMsg('Sending...');
    const r = await sendVisitorText(sb(), v.id, 'late', Number(late));
    setSoMsg(r.message);
  };
  const open = (v: ViewingRow) => { setSoMsg(''); setSel(v); };
  const Who = ({ v, children }: { v: ViewingRow; children: React.ReactNode }) => look ? <button type="button" onClick={() => open(v)} aria-haspopup="dialog" className="min-w-0 text-left">{children}</button> : <div className="min-w-0">{children}</div>;

  const now = Date.now();
  const upcoming = rows.filter((r) => r.status === 'booked' && new Date(r.starts_at).getTime() >= now - 3_600_000);
  const requests = rows.filter((r) => r.status === 'requested' && new Date(r.starts_at).getTime() >= now - 3_600_000).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = rows.filter((r) => !upcoming.includes(r) && !requests.includes(r)).slice(0, 15);

  const list = (items: ViewingRow[], actions: boolean) => items.length === 0 ? <p className="text-sm text-slate-500">Nothing here.</p> : (
    <ul className="divide-y divide-slate-100">
      {items.map((v) => (
        <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
          <Who v={v}>
            <p className="font-semibold text-slate-900">{fmt(v.starts_at)} · {v.visitor_name}</p>
            <p className="truncate text-xs text-slate-500">{v.propertyLabel}{v.visitor_phone ? ` · ${v.visitor_phone}` : ''}{v.notes ? ` · ${v.notes}` : ''}</p>
          </Who>
          {actions ? (
            <div className="flex gap-1.5 text-xs font-semibold">
              <button type="button" onClick={() => setStatus(v.id, 'done')} className="rounded-[3px] border border-slate-300 px-2 py-1 text-slate-700">Done</button>
              <button type="button" onClick={() => setStatus(v.id, 'no_show')} className="rounded-[3px] border border-slate-300 px-2 py-1 text-slate-700">No show</button>
              <button type="button" onClick={() => setStatus(v.id, 'cancelled')} className="rounded-[3px] border border-slate-300 px-2 py-1 text-red-700">Cancel</button>
            </div>
          ) : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600">{v.status.replace('_', ' ')}</span>}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {requests.length > 0 && (
          <section className="border-t pt-5 ag-rule">
            <h2 className="mb-2 ag-display text-xl font-semibold text-slate-900">Asked for online <span className="ag-alert">{requests.length}</span></h2>
            <ul className="divide-y divide-slate-100">
              {requests.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <Who v={v}>
                    <p className="font-semibold text-slate-900">{fmt(v.starts_at)} · {v.visitor_name}</p>
                    <p className="truncate text-xs text-slate-500">{v.propertyLabel}{v.visitor_phone ? ` · ${v.visitor_phone}` : ''}</p>
                  </Who>
                  <div className="flex gap-1.5 text-xs font-semibold">
                    <button type="button" onClick={() => setStatus(v.id, 'booked')} className="rounded-[3px] ag-btn px-3 py-1">Confirm</button>
                    <button type="button" onClick={() => setStatus(v.id, 'cancelled')} className="rounded-[3px] border border-slate-300 px-2 py-1 text-red-700">Decline</button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">Confirming books the slot. Email or call the buyer from the enquiry to let them know.</p>
          </section>
        )}
        <section className="border-t pt-5 ag-rule">
          <h2 className="mb-2 ag-display text-xl font-semibold text-slate-900">Upcoming</h2>
          {list(upcoming, true)}
        </section>
        <section className="border-t pt-5 ag-rule">
          <h2 className="mb-2 ag-display text-xl font-semibold text-slate-900">Past and closed</h2>
          {list(past, false)}
        </section>
      </div>
      <div className="space-y-8">
      <form onSubmit={add} className="h-fit space-y-3 border-t pt-5 ag-rule">
        <h2 className="ag-display text-xl font-semibold text-slate-900">Book a viewing</h2>
        <label className="block text-xs font-semibold text-slate-600">Visitor name<input name="name" required minLength={2} className={`${input} mt-1`} /></label>
        <label className="block text-xs font-semibold text-slate-600">Phone (optional)<input name="phone" className={`${input} mt-1`} /></label>
        <label className="block text-xs font-semibold text-slate-600">Property
          <select name="property" className={`${input} mt-1`}><option value="">Not linked</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
        </label>
        <label className="block text-xs font-semibold text-slate-600">Date and time<input name="when" type="datetime-local" required className={`${input} mt-1`} /></label>
        <label className="block text-xs font-semibold text-slate-600">Notes (optional)<input name="notes" className={`${input} mt-1`} /></label>
        {err && <p className="text-xs text-red-600">{err}</p>}
        <button disabled={busy} className="w-full rounded-[3px] ag-btn px-3 py-2 text-sm disabled:opacity-60">{busy ? 'Saving…' : 'Add to calendar'}</button>
      </form>
      </div>
      {look && (
        <SlideOut open={!!sel} onClose={() => setSel(null)} title={sel?.visitor_name || ''} subtitle={sel ? `Viewing · ${sel.propertyLabel}` : ''}
          badge={sel ? <div style={{ marginTop: 8 }}><span className="hv-pill" style={{ textTransform: 'capitalize' }}>{sel.status.replace('_', ' ')}</span></div> : null}
          footer={sel ? <>
            {sel.status === 'requested' && <button type="button" className="hv-btn-blue" onClick={() => setStatus(sel.id, 'booked')}>Confirm</button>}
            {sel.status === 'booked' && <><button type="button" className="hv-btn-blue" onClick={() => setStatus(sel.id, 'done')}>Done</button><button type="button" className="hv-btn-soft" onClick={() => setStatus(sel.id, 'no_show')}>No show</button></>}
            {(sel.status === 'booked' || sel.status === 'requested') && <button type="button" className="hv-btn-soft" style={{ color: '#FF3B30', background: 'rgba(255,59,48,0.1)' }} onClick={() => setStatus(sel.id, 'cancelled')}>{sel.status === 'requested' ? 'Decline' : 'Cancel'}</button>}
            <Link href="/dashboard/calendar" className="hv-link" style={{ marginLeft: 'auto' }}>Open in calendar</Link>
          </> : null}>
          {sel && (<>
            <div className="hv-so-kv"><span>When</span><b>{fmt(sel.starts_at)}</b><span>Home</span><b>{sel.propertyLabel}</b><span>Visitor</span><b>{sel.visitor_name}{sel.visitor_phone ? <> · <a href={`tel:${sel.visitor_phone}`} className="hv-link">{sel.visitor_phone}</a></> : ''}</b></div>
            {sel.notes && <><div className="hv-so-sec">Notes</div><div className="hv-so-note">{sel.notes}</div></>}
            <div className="hv-so-sec">The day</div>
            <div className="hv-so-chips"><Link href={`/dashboard/route?date=${new Date(sel.starts_at).toLocaleDateString('en-CA', { timeZone: 'Europe/London' })}`}>Day route and drive times</Link>{sel.property_id && <Link href={`/dashboard/listings/${sel.property_id}`}>Open the listing</Link>}</div>
            {sel.status === 'booked' && sel.visitor_phone && (<>
              <div className="hv-so-sec">Running late?</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <select value={late} onChange={(e) => setLate(e.target.value)} className="hv-sel" aria-label="Minutes late">{[10, 15, 20, 30, 45].map((m) => <option key={m} value={m}>{m} min</option>)}</select>
                <button type="button" className="hv-btn-soft" onClick={() => sendLate(sel)}>Text {sel.visitor_name.split(' ')[0]}</button>
                <small className="hv-muted">uses 1 SMS credit</small>
              </div>
              {soMsg && <p className="hv-muted" role="status">{soMsg}</p>}
            </>)}
          </>)}
        </SlideOut>
      )}
      <ViewingHoursForm agencyId={agencyId} initial={viewingHours} slotMinutes={slotMinutes} />
    </div>
  );
}
