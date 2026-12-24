'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { REPEAT_LABEL, dateKey, toLocalInput, type Profile, type Recurrence } from '@/lib/agent-calendar';

export type Opt = { id: string; label: string };
type Kind = 'viewing' | 'valuation' | 'meeting' | 'photos' | 'other' | 'task';
const KINDS: [Kind, string][] = [['viewing', 'Viewing'], ['valuation', 'Valuation'], ['meeting', 'Meeting'], ['photos', 'Photos'], ['other', 'Other'], ['task', 'Task']];
const field = 'w-full rounded-md border border-[var(--ag-rule)] bg-[var(--ag-field)] px-2.5 py-2 text-sm text-[var(--ag-ink)]';
const lab = 'mb-1 block text-xs font-semibold text-[var(--ag-muted)]';

export function NewEventDialog({ agencyId, profiles, properties, valuations, slotMinutes, start, kind: k0, onClose, onSaved }: {
  agencyId: string; profiles: Profile[]; properties: Opt[]; valuations: (Opt & { address: string })[]; slotMinutes: number; start: Date; kind: Kind; onClose: () => void; onSaved: () => void;
}) {
  const [kind, setKind] = useState<Kind>(k0);
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState(toLocalInput(start));
  const [dur, setDur] = useState(kind === 'viewing' ? slotMinutes : 60);
  const [who, setWho] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [repeat, setRepeat] = useState<'' | Recurrence['freq']>('');
  const [until, setUntil] = useState('');
  const [prop, setProp] = useState('');
  const [val, setVal] = useState('');
  const [addr, setAddr] = useState('');
  const [notes, setNotes] = useState('');
  const [person, setPerson] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const pickKind = (x: Kind) => { setKind(x); setDur(x === 'viewing' ? slotMinutes : 60); setErr(''); };
  const pickVal = (id: string) => {
    setVal(id);
    const v = valuations.find((x) => x.id === id);
    if (v) { setAddr(v.address); if (!title) setTitle(`Valuation · ${v.address}`); }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const d = new Date(when);
    if (isNaN(d.getTime())) return setErr('Choose a date and time.');
    const sb = createSupabaseBrowserClient();
    setBusy(true);
    let error: any = null;
    if (kind === 'viewing') {
      if (!who.trim()) { setBusy(false); return setErr('Add the visitor’s name.'); }
      ({ error } = await sb.from('viewings').insert({
        agency_id: agencyId, visitor_name: who.trim(), visitor_phone: phone.trim() || null, visitor_email: email.trim() || null, property_id: prop || null, starts_at: d.toISOString(),
        duration_minutes: dur, assigned_to: person || null, notes: notes.trim() || null, status: 'booked',
      }));
    } else if (kind === 'task') {
      if (!title.trim()) { setBusy(false); return setErr('Give the task a name.'); }
      ({ error } = await sb.from('agent_tasks').insert({ agency_id: agencyId, title: title.trim(), due_date: dateKey(d), assigned_to: person || null, notes: notes.trim() || null }));
    } else {
      const t = title.trim() || (kind === 'valuation' && addr ? `Valuation · ${addr}` : '');
      if (!t) { setBusy(false); return setErr('Give the event a title.'); }
      ({ error } = await sb.from('agent_events').insert({
        agency_id: agencyId, kind, title: t, starts_at: d.toISOString(), ends_at: new Date(d.getTime() + dur * 60000).toISOString(),
        address: addr.trim() || null, notes: notes.trim() || null, assigned_to: person || null, property_id: kind === 'valuation' ? null : prop || null, valuation_id: val || null,
        recurrence: repeat ? { freq: repeat, until: until || null } : null,
      }));
    }
    setBusy(false);
    if (error) return setErr('That did not save. Please try again.');
    onSaved(); onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-[var(--ag-rule)] bg-[var(--ag-field)] p-5 text-[var(--ag-ink)] shadow-2xl" aria-label="New calendar entry">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">New</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-[var(--ag-muted)] hover:bg-[var(--ag-wash)]"><X className="h-4 w-4" /></button>
        </div>
        <div className="mb-4 flex flex-wrap gap-1" role="tablist">
          {KINDS.map(([id, l]) => (
            <button key={id} type="button" role="tab" aria-selected={kind === id} onClick={() => pickKind(id)} className={`rounded-md border px-2.5 py-1 text-[13px] font-semibold ${kind === id ? 'border-[var(--ag-action)] bg-[var(--ag-action)] text-[var(--ag-on-action)]' : 'border-[var(--ag-rule)] hover:bg-[var(--ag-wash)]'}`}>{l}</button>
          ))}
        </div>
        <div className="space-y-3">
          {kind === 'viewing' ? (
            <>
              <div><label className={lab} htmlFor="ne-prop">Listing</label>
                <select id="ne-prop" className={field} value={prop} onChange={(e) => setProp(e.target.value)}><option value="">No listing linked</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={lab} htmlFor="ne-who">Visitor name</label><input id="ne-who" className={field} value={who} onChange={(e) => setWho(e.target.value)} /></div>
                <div><label className={lab} htmlFor="ne-ph">Phone</label><input id="ne-ph" className={field} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" /></div>
              </div>
              <div><label className={lab} htmlFor="ne-em">Email (so you can confirm or move it by email)</label><input id="ne-em" type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            </>
          ) : (
            <>
              {kind === 'valuation' && valuations.length > 0 && (
                <div><label className={lab} htmlFor="ne-val">From a valuation request</label>
                  <select id="ne-val" className={field} value={val} onChange={(e) => pickVal(e.target.value)}><option value="">Not linked</option>{valuations.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}</select></div>
              )}
              <div><label className={lab} htmlFor="ne-title">{kind === 'task' ? 'Task' : 'Title'}</label><input id="ne-title" className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'photos' ? 'Photographer at 12 Oak Road' : kind === 'task' ? 'Chase the solicitor' : ''} /></div>
              {kind !== 'task' && <div><label className={lab} htmlFor="ne-addr">Where (optional)</label><input id="ne-addr" className={field} value={addr} onChange={(e) => setAddr(e.target.value)} /></div>}
              {(kind === 'meeting' || kind === 'photos') && properties.length > 0 && (
                <div><label className={lab} htmlFor="ne-prop2">Listing (optional)</label>
                  <select id="ne-prop2" className={field} value={prop} onChange={(e) => setProp(e.target.value)}><option value="">None</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
              )}
            </>
          )}
          <div className={kind === 'task' ? '' : 'grid grid-cols-[1fr_110px] gap-3'}>
            <div><label className={lab} htmlFor="ne-when">{kind === 'task' ? 'Due date' : 'Starts'}</label>
              <input id="ne-when" type={kind === 'task' ? 'date' : 'datetime-local'} className={field} value={kind === 'task' ? when.slice(0, 10) : when} onChange={(e) => setWhen(kind === 'task' ? `${e.target.value}T09:00` : e.target.value)} /></div>
            {kind !== 'task' && (
              <div><label className={lab} htmlFor="ne-dur">Length</label>
                <select id="ne-dur" className={field} value={dur} onChange={(e) => setDur(Number(e.target.value))}>{[15, 20, 30, 45, 60, 90, 120, 180, 240].map((m) => <option key={m} value={m}>{m < 60 ? `${m} min` : `${m / 60} hr`}</option>)}</select></div>
            )}
          </div>
          {kind !== 'task' && kind !== 'viewing' && (
            <div className="grid grid-cols-2 gap-3">
              <div><label className={lab} htmlFor="ne-rep">Repeats</label>
                <select id="ne-rep" className={field} value={repeat} onChange={(e) => setRepeat(e.target.value as any)}><option value="">Does not repeat</option>{(Object.keys(REPEAT_LABEL) as Recurrence['freq'][]).map((f) => <option key={f} value={f}>{REPEAT_LABEL[f]}</option>)}</select></div>
              {repeat && <div><label className={lab} htmlFor="ne-until">Until (optional)</label><input id="ne-until" type="date" className={field} value={until} onChange={(e) => setUntil(e.target.value)} /></div>}
            </div>
          )}
          <div><label className={lab} htmlFor="ne-with">{kind === 'task' ? 'Assigned to' : 'With'}</label>
            <select id="ne-with" className={field} value={person} onChange={(e) => setPerson(e.target.value)}><option value="">Nobody yet</option>{profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div><label className={lab} htmlFor="ne-notes">Notes (only your team sees these)</label><textarea id="ne-notes" rows={2} className={field} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        </div>
        {err && <p className="mt-3 text-sm font-semibold text-[var(--ag-alert)]" role="alert">{err}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-md border border-[var(--ag-rule)] px-4 py-2 text-sm font-semibold hover:bg-[var(--ag-wash)]">Cancel</button>
          <button type="submit" disabled={busy} className="rounded-md bg-[var(--ag-action)] px-4 py-2 text-sm font-semibold text-[var(--ag-on-action)] disabled:opacity-50">{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
