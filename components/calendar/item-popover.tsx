'use client';

import { useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { sendVisitorText } from '@/lib/sms-client';
import { ViewingTools } from './viewing-tools';
import { REPEAT_LABEL, fmtTime, mins, moveItem, toLocalInput, type CalItem, type Notice, type Profile, type TravelHop } from '@/lib/agent-calendar';

const W = 320;
const btn = 'rounded-md border border-[var(--ag-rule)] px-3 py-1.5 text-[13px] font-semibold hover:bg-[var(--ag-wash)] disabled:opacity-50';
const primary = 'rounded-md border border-[var(--ag-action)] bg-[var(--ag-action)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ag-on-action)] disabled:opacity-50';

export function ItemPopover({ item, rect, profiles, clashWith, hop, onClose, onChanged }: {
  item: CalItem; rect: DOMRect; profiles: Profile[]; clashWith: string[]; hop: TravelHop | null; onClose: () => void; onChanged: (n?: Notice) => void;
}) {
  const [moving, setMoving] = useState(false);
  const [when, setWhen] = useState(toLocalInput(item.start));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const raw = item.id.slice(2).split('@')[0];
  const isViewing = item.src === 'viewing';
  const isOffer = item.src === 'offer';
  const notice = (action: Notice['action'], when?: Date): Notice | undefined => (isViewing && (item.email || item.phone) ? { viewingId: raw, action, name: item.who, email: item.email, phone: item.phone, when } : undefined);
  const [late, setLate] = useState(15);
  const [txt, setTxt] = useState<{ ok: boolean; message: string } | null>(null);
  const text = async () => { setBusy(true); setTxt(null); setTxt(await sendVisitorText(createSupabaseBrowserClient(), raw, 'late', late)); setBusy(false); };
  const table = isViewing ? 'viewings' : 'agent_events';

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  let left = rect.right + 10;
  if (left + W > vw - 8) left = Math.max(8, rect.left - W - 10);
  if (left < 8) left = Math.max(8, Math.min(vw - W - 8, rect.left));
  const top = Math.max(8, Math.min(rect.top - 8, vh - 520));

  const run = async (patch: Record<string, unknown> | null, del = false, n?: Notice) => {
    setBusy(true); setErr('');
    const sb = createSupabaseBrowserClient();
    const id = item.seriesId || raw;
    const { error } = del ? await sb.from(table).delete().eq('id', id) : await sb.from(table).update(patch as any).eq('id', id);
    setBusy(false);
    if (error) return setErr('That did not save. Please try again.');
    onChanged(n); onClose();
  };
  const move = async () => {
    const d = new Date(when);
    if (isNaN(d.getTime())) return setErr('Choose a date and time.');
    setBusy(true); setErr('');
    const ok = await moveItem(createSupabaseBrowserClient(), item, d, new Date(d.getTime() + mins(item.start, item.end) * 60000));
    setBusy(false);
    if (!ok) return setErr('That did not save. Please try again.');
    onChanged(notice('moved', d)); onClose();
  };
  const person = profiles.find((p) => p.id === item.assignedTo);

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div role="dialog" aria-label={item.title} className="fixed z-50 rounded-2xl border border-[var(--ag-rule)] bg-[var(--ag-field)] p-4 text-[var(--ag-ink)] shadow-2xl" style={{ left, top, width: W, maxHeight: vh - 16, overflowY: 'auto' }}>
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded p-1 text-[var(--ag-muted)] hover:bg-[var(--ag-wash)]"><X className="h-4 w-4" /></button>
        <h3 className="pr-6 text-[16px] font-semibold leading-snug">{item.title}</h3>
        <p className="mt-0.5 text-xs text-[var(--ag-muted)]">
          {item.start.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {item.allDay ? 'All day' : `${fmtTime(item.start)} to ${fmtTime(item.end)}`}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {isViewing && item.status === 'requested' && <span className="rounded-[3px] bg-[#FBF0DC] px-1.5 py-0.5 text-[11px] font-semibold text-[#7a4f0c]">Not confirmed</span>}
          {isViewing && item.status === 'booked' && <span className="rounded-[3px] bg-[#E3EFEE] px-1.5 py-0.5 text-[11px] font-semibold text-[#124E50]">Confirmed</span>}
          {isViewing && item.status === 'done' && <span className="rounded-[3px] bg-[#E9ECEE] px-1.5 py-0.5 text-[11px] font-semibold text-[#27323A]">Done</span>}
          {isViewing && item.status === 'no_show' && <span className="rounded-[3px] bg-[#FBE6E2] px-1.5 py-0.5 text-[11px] font-semibold text-[#B3361F]">No show</span>}
          {clashWith.length > 0 && <span className="rounded-[3px] bg-[#FBE6E2] px-1.5 py-0.5 text-[11px] font-semibold text-[#B3361F]">Clashes with {clashWith[0]}{clashWith.length > 1 ? ` and ${clashWith.length - 1} more` : ''}</span>}
        </div>
        <dl className="mt-3 grid grid-cols-[88px_1fr] gap-x-2 gap-y-1.5 border-y border-[var(--ag-rule)] py-3 text-[13px]">
          {item.who && (<><dt className="text-[var(--ag-muted)]">Visitor</dt><dd className="font-medium">{item.who}</dd></>)}
          {item.phone && (<><dt className="text-[var(--ag-muted)]">Phone</dt><dd><a className="font-medium underline underline-offset-2" href={`tel:${item.phone}`}>{item.phone}</a></dd></>)}
          {item.address && (<><dt className="text-[var(--ag-muted)]">Where</dt><dd className="font-medium">{item.address}</dd></>)}
          {!isOffer && <dt className="text-[var(--ag-muted)]">With</dt>}
          {!isOffer && <dd>
            <select
              className="w-full rounded-md border border-[var(--ag-rule)] bg-[var(--ag-field)] px-2 py-1 text-[13px]" value={item.assignedTo || ''} disabled={busy}
              onChange={(e) => run({ assigned_to: e.target.value || null })} aria-label="Assigned to"
            >
              <option value="">Nobody yet</option>
              {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            {!person && !profiles.length && <span className="text-xs text-[var(--ag-muted)]">Add team members under Team.</span>}
          </dd>}
          {item.notes && (<><dt className="text-[var(--ag-muted)]">Notes</dt><dd className="whitespace-pre-wrap">{item.notes}</dd></>)}
        </dl>
        {isOffer && <p className="mt-2 text-xs text-[var(--ag-muted)]">Set on the Offers page. Answer the buyer before this time.</p>}
        {isViewing && <ViewingTools item={item} profiles={profiles} hop={hop} onChanged={() => onChanged()} />}
        {!isViewing && hop && <p className="mt-2 text-[11px] text-[var(--ag-muted)]">About {hop.minutes} min from the last stop{hop.minutes > hop.gap ? `, but there is only ${hop.gap} min between them` : ''}. This is an estimate from the distance between the two addresses.</p>}
        {isOffer ? (
          <div className="mt-3 flex gap-2"><Link href="/dashboard/offers" className={primary}>Open offers</Link></div>
        ) : moving ? (
          <div className="mt-3 flex items-center gap-2">
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="min-w-0 flex-1 rounded-md border border-[var(--ag-rule)] bg-[var(--ag-field)] px-2 py-1.5 text-[13px]" aria-label="New date and time" />
            <button type="button" className={primary} disabled={busy} onClick={move}>Save</button>
            <button type="button" className={btn} onClick={() => setMoving(false)}>Cancel</button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {isViewing && item.status === 'requested' && <button type="button" className={primary} disabled={busy} onClick={() => run({ status: 'booked' }, false, notice('confirmed', item.start))}>Confirm</button>}
            <button type="button" className={btn} onClick={() => setMoving(true)}>Move</button>
            {isViewing && item.enquiryId && <Link href="/dashboard/enquiries" className={btn}>Open enquiries</Link>}
            {isViewing && item.status === 'booked' && <button type="button" className={btn} disabled={busy} onClick={() => run({ status: 'done' })}>Mark done</button>}
            {isViewing && (item.status === 'booked' || item.status === 'requested') && <button type="button" className={btn} disabled={busy} onClick={() => run({ status: 'no_show' })}>No show</button>}
            {isViewing ? <button type="button" className={btn} disabled={busy} onClick={() => { if (confirm('Cancel this viewing? It will leave your calendar.')) run({ status: 'cancelled' }, false, notice('cancelled')); }}>Cancel viewing</button>
              : <button type="button" className={btn} disabled={busy} onClick={() => { if (confirm(item.seriesId ? 'Delete this event and every repeat of it?' : 'Delete this event?')) run(null, true); }}>Delete</button>}
          </div>
        )}
        {isViewing && item.phone && (item.status === 'booked' || item.status === 'requested') && !moving && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--ag-rule)] pt-3">
            <span className="text-[13px] font-semibold">Running late?</span>
            <select value={late} onChange={(e) => setLate(Number(e.target.value))} aria-label="Minutes late" className="rounded-md border border-[var(--ag-rule)] bg-[var(--ag-field)] px-2 py-1 text-[13px]">{[10, 15, 20, 30, 45].map((m) => <option key={m} value={m}>{m} min</option>)}</select>
            <button type="button" className={btn} disabled={busy} onClick={text}>Text them</button>
            <Link href="/dashboard/sms" className="text-[11px] underline text-[var(--ag-muted)]">SMS credits</Link>
            {txt && <p role="status" className={`w-full text-xs font-semibold ${txt.ok ? 'text-[var(--ag-ok)]' : 'text-[var(--ag-alert)]'}`}>{txt.message}</p>}
          </div>
        )}
        {isViewing && <p className="mt-2 text-[11px] text-[var(--ag-muted)]">{item.email ? 'After you confirm, move or cancel, you can email the visitor from here.' : 'There is no email address for this visitor, so phone them about any change.'}</p>}
        {item.seriesId && item.recurrence && <p className="mt-2 text-[11px] text-[var(--ag-muted)]">{REPEAT_LABEL[item.recurrence.freq]}{item.recurrence.until ? ` until ${new Date(item.recurrence.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}. Moving or deleting changes every repeat.</p>}
        {err && <p className="mt-2 text-xs font-semibold text-[var(--ag-alert)]" role="alert">{err}</p>}
      </div>
    </>
  );
}
