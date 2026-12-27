'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type Shift = { id: string; profile_id: string; starts_at: string; ends_at: string; note: string | null };
const tm = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });

export function RotaManager({ agencyId, team, shifts, days }: { agencyId: string; team: { id: string; name: string }[]; shifts: Shift[]; days: string[] }) {
  const router = useRouter();
  const [f, setF] = useState({ profile: team[0]?.id || '', date: days[0], from: '10:00', to: '13:00', note: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const name = (id: string) => team.find((t) => t.id === id)?.name || 'Someone';
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const a = new Date(`${f.date}T${f.from}:00`), b = new Date(`${f.date}T${f.to}:00`);
    if (!(b > a)) return setErr('The end time must be after the start time.');
    setBusy(true);
    const { error } = await createSupabaseBrowserClient().from('rota_shifts').insert({ agency_id: agencyId, profile_id: f.profile, starts_at: a.toISOString(), ends_at: b.toISOString(), note: f.note.trim() || null });
    setBusy(false);
    if (error) return setErr('Could not save that shift.');
    router.refresh();
  };
  const del = async (id: string) => { await createSupabaseBrowserClient().from('rota_shifts').delete().eq('id', id); router.refresh(); };
  const inp = 'border border-slate-300 px-2 py-1.5 text-sm';
  return (
    <div>
      {team.length === 0 ? <p className="text-sm text-slate-600">Add your team under Team first, then you can build a rota.</p> : (
        <form onSubmit={add} className="mb-5 flex flex-wrap items-end gap-3 border border-slate-200 bg-white p-4 text-sm" style={{ borderRadius: 3 }}>
          <label>Who<select value={f.profile} onChange={(e) => setF({ ...f, profile: e.target.value })} className={`${inp} mt-1 block`} style={{ borderRadius: 3 }}>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          <label>Day<input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={`${inp} mt-1 block`} style={{ borderRadius: 3 }} /></label>
          <label>From<input type="time" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} className={`${inp} mt-1 block`} style={{ borderRadius: 3 }} /></label>
          <label>To<input type="time" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} className={`${inp} mt-1 block`} style={{ borderRadius: 3 }} /></label>
          <label>Note<input value={f.note} maxLength={200} onChange={(e) => setF({ ...f, note: e.target.value })} className={`${inp} mt-1 block`} style={{ borderRadius: 3 }} placeholder="optional" /></label>
          <button disabled={busy} className="bg-[#124E50] px-3 py-1.5 font-semibold text-white" style={{ borderRadius: 3 }}>Add shift</button>
          {err && <span className="text-red-700">{err}</span>}
        </form>
      )}
      <div className="overflow-x-auto border border-slate-200 bg-white" style={{ borderRadius: 3 }}>
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th className="p-3 font-medium">Day</th><th className="p-3 font-medium">Cover</th></tr></thead>
          <tbody>{days.map((d) => {
            const list = shifts.filter((s) => dayKey(s.starts_at) === d).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
            return (
              <tr key={d} className="border-t border-slate-100 align-top">
                <td className="p-3 font-medium whitespace-nowrap">{new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                <td className="p-3">{list.length === 0 ? <span className="text-slate-400">Nobody</span> : list.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 py-0.5"><span>{tm(s.starts_at)} to {tm(s.ends_at)}: <b>{name(s.profile_id)}</b>{s.note ? <span className="text-slate-500"> ({s.note})</span> : null}</span><button onClick={() => del(s.id)} className="text-xs font-semibold text-red-700 hover:underline">Remove</button></div>))}
                </td>
              </tr>);
          })}</tbody>
        </table>
      </div>
    </div>
  );
}
