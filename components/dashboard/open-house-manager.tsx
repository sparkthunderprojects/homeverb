'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { CopyField } from '@/components/dashboard/copy-field';
import { SITE_URL } from '@/lib/site';

export type OhEvent = { id: string; code: string; property_id: string; starts_at: string; ends_at: string; address: string };
export type OhCheckin = { id: string; event_id: string; name: string; contact: string; situation: string | null; contact_ok: boolean; brochure_ok: boolean; mark: string | null; created_at: string };
type Opt = { id: string; label: string; start: string | null; end: string | null };

const SIT: Record<string, string> = { just_looking: 'Just looking', first_home: 'First home', mortgage_agreed: 'Buying, mortgage agreed', selling_first: 'Selling first', cash: 'Cash buyer', investor: 'Investor' };
const input = 'w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
const tm = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const defaultStart = () => { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); d.setHours(11, 0, 0, 0); return d; };
const csv = (v: string) => `"${v.replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;

export function OpenHouseManager({ events, checkins, properties }: { events: OhEvent[]; checkins: OhCheckin[]; properties: Opt[] }) {
  const router = useRouter();
  const [sel, setSel] = useState<string | null>(events[0]?.id ?? null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [prop, setProp] = useState(properties[0]?.id || '');
  const p0 = properties.find((p) => p.id === prop);
  const [start, setStart] = useState(localInput(defaultStart()));
  const [end, setEnd] = useState(localInput(new Date(defaultStart().getTime() + 2 * 3600000)));
  const sb = () => createSupabaseBrowserClient();

  const pick = (id: string) => {
    setProp(id);
    const p = properties.find((x) => x.id === id);
    if (p?.start && p?.end && new Date(p.end).getTime() > Date.now()) { setStart(localInput(new Date(p.start))); setEnd(localInput(new Date(p.end))); }
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!prop) return setErr('Choose a listing.');
    const s = new Date(start), en = new Date(end);
    if (!(en > s)) return setErr('The end time must be after the start.');
    setBusy(true);
    const { data: au } = await sb().from('agent_users').select('agent_id').maybeSingle();
    const { data, error } = await sb().from('open_house_events').insert({ property_id: prop, agency_id: au?.agent_id, starts_at: s.toISOString(), ends_at: en.toISOString() }).select('id').maybeSingle();
    setBusy(false);
    if (error || !data) return setErr('Could not create the open house. Please try again.');
    setSel(data.id);
    router.refresh();
  };

  const ev = events.find((e) => e.id === sel) || null;
  const rows = useMemo(() => checkins.filter((c) => c.event_id === sel), [checkins, sel]);
  const [marks, setMarks] = useState<Record<string, string | null>>({});
  const markOf = (c: OhCheckin) => (c.id in marks ? marks[c.id] : c.mark);
  const setMark = async (c: OhCheckin, v: string) => {
    setMarks((m) => ({ ...m, [c.id]: v || null }));
    const { error } = await sb().from('open_house_checkins').update({ mark: v || null }).eq('id', c.id);
    if (error) { setMarks((m) => ({ ...m, [c.id]: c.mark })); setErr('Could not save that mark.'); }
  };
  const remove = async (c: OhCheckin) => {
    if (!window.confirm(`Delete ${c.name}'s details now? This cannot be undone.`)) return;
    const { error } = await sb().from('open_house_checkins').delete().eq('id', c.id);
    if (error) return setErr('Could not delete that entry.');
    router.refresh();
  };
  const download = () => {
    if (!ev) return;
    const head = ['Name', 'Contact', 'Situation', 'Happy to be contacted', 'Marked', 'Signed in at'];
    const lines = rows.map((c) => [c.name, c.contact, c.situation ? SIT[c.situation] : '', c.contact_ok ? 'Yes' : 'No', markOf(c) === 'follow_up' ? 'Follow up' : markOf(c) === 'valuation' ? 'Valuation' : '', new Date(c.created_at).toLocaleString('en-GB', { timeZone: 'Europe/London' })].map(csv).join(','));
    const blob = new Blob([[head.map(csv).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `open-house-${ev.address.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const stat = (n: number, l: string) => <div className="flex-1 rounded-[3px] border border-slate-200 px-3 py-2.5"><b className="block text-2xl text-slate-900">{n}</b><span className="text-xs text-slate-500">{l}</span></div>;

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <div className="space-y-6">
        <form onSubmit={create} className="space-y-3 rounded-[3px] border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">New open house</h2>
          {properties.length === 0 ? <p className="text-sm text-slate-500">Add a live listing first.</p> : (
            <>
              <label className="block text-xs font-medium text-slate-600">Listing<select value={prop} onChange={(e) => pick(e.target.value)} className={`${input} mt-1`}>{properties.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
              <label className="block text-xs font-medium text-slate-600">Starts<input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required className={`${input} mt-1`} /></label>
              <label className="block text-xs font-medium text-slate-600">Ends<input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} required className={`${input} mt-1`} /></label>
              {p0 && <p className="text-xs text-slate-500">Visitors can sign in from 2 hours before the start until 6 hours after the end.</p>}
              {err && <p className="text-sm text-red-700">{err}</p>}
              <button disabled={busy} className="ag-btn w-full px-4 py-2.5 text-sm disabled:opacity-60">{busy ? 'Creating…' : 'Create and get the sign'}</button>
            </>
          )}
        </form>
        <div className="rounded-[3px] border border-slate-200 bg-white">
          <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">Your open houses</h2>
          {events.length === 0 ? <p className="p-4 text-sm text-slate-500">None yet.</p> : (
            <ul className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
              {events.map((e) => {
                const n = checkins.filter((c) => c.event_id === e.id).length;
                return (
                  <li key={e.id}>
                    <button onClick={() => setSel(e.id)} className={`block w-full px-4 py-3 text-left text-sm hover:bg-slate-50 ${sel === e.id ? 'bg-slate-50' : ''}`}>
                      <span className="block font-medium text-slate-900">{e.address}</span>
                      <span className="text-xs text-slate-500">{day(e.starts_at)}, {tm(e.starts_at)} · {n} signed in</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div>
        {!ev ? <p className="rounded-[3px] border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Create an open house to get your sign and QR code.</p> : (
          <div className="rounded-[3px] border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Open house, {ev.address}</h2>
                <p className="text-sm text-slate-500">{day(ev.starts_at)}, {tm(ev.starts_at)} to {tm(ev.ends_at)}</p>
              </div>
              <div className="flex gap-2">
                <Link href={`/dashboard/open-house/${ev.id}/sign`} className="ag-btn px-4 py-2 text-sm">Print the sign</Link>
                <button onClick={download} disabled={rows.length === 0} className="rounded-[3px] border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Download list</button>
              </div>
            </div>
            <div className="mt-3"><CopyField value={`${SITE_URL}/in/${ev.code}`} /></div>
            {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
            <div className="mt-4 flex flex-wrap gap-2.5">
              {stat(rows.length, 'Signed in')}
              {stat(rows.filter((r) => r.contact_ok).length, 'Happy to be contacted')}
              {stat(rows.filter((r) => r.situation === 'selling_first').length, 'Selling first')}
              {stat(rows.filter((r) => r.situation === 'mortgage_agreed').length, 'Mortgage agreed')}
            </div>
            {rows.length === 0 ? <p className="mt-5 text-sm text-slate-500">Nobody has signed in yet.</p> : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr className="border-b border-slate-200 text-xs text-slate-500"><th className="py-2 pr-3 font-semibold">Name</th><th className="py-2 pr-3 font-semibold">Contact</th><th className="py-2 pr-3 font-semibold">Situation</th><th className="py-2 pr-3 font-semibold">Marked</th><th className="py-2 pr-3 font-semibold">Time</th><th /></tr></thead>
                  <tbody>
                    {rows.map((c) => (
                      <tr key={c.id} className="border-b border-slate-100 align-top">
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">{c.name}{c.brochure_ok && <span className="ml-1.5 text-[11px] font-medium text-slate-500">wanted brochure</span>}</td>
                        <td className="py-2.5 pr-3 text-slate-700">{c.contact}</td>
                        <td className="py-2.5 pr-3 text-slate-700">{c.situation ? SIT[c.situation] : '—'}</td>
                        <td className="py-2.5 pr-3">
                          {c.contact_ok ? (
                            <select value={markOf(c) || ''} onChange={(e) => setMark(c, e.target.value)} aria-label={`Mark ${c.name}`} className="rounded-[3px] border border-slate-300 px-1.5 py-1 text-xs font-semibold text-[#124E50]">
                              <option value="">Not marked</option><option value="follow_up">Follow up</option><option value="valuation">Valuation</option>
                            </select>
                          ) : <span className="rounded-[3px] border border-slate-300 px-1.5 py-0.5 text-xs font-semibold text-slate-500">No contact</span>}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-500">{tm(c.created_at)}</td>
                        <td className="py-2.5 text-right"><button onClick={() => remove(c)} className="text-xs text-slate-400 hover:text-red-700">Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-4 text-xs text-slate-500">Visitors who did not agree to be contacted show as &quot;No contact&quot;: please do not contact them. Details are deleted automatically 30 days after sign-in.</p>
          </div>
        )}
      </div>
    </div>
  );
}
