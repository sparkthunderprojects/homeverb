'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const DAYS = [['mon', 'Monday'], ['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday'], ['fri', 'Friday'], ['sat', 'Saturday'], ['sun', 'Sunday']] as const;
type Hours = Record<string, [string, string] | undefined>;
const input = 'rounded-[3px] border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900';

/** When buyers can ask for a viewing. Leave every day off and the site falls back to a plain request. */
export function ViewingHoursForm({ agencyId, initial, slotMinutes }: { agencyId: string; initial: Hours | null; slotMinutes: number }) {
  const router = useRouter();
  const [hours, setHours] = useState<Hours>(initial || {});
  const [mins, setMins] = useState(slotMinutes || 30);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const toggle = (k: string, on: boolean) => setHours((h) => ({ ...h, [k]: on ? (h[k] || (k === 'sat' || k === 'sun' ? ['10:00', '13:00'] : ['10:00', '17:00'])) : undefined }));
  const set = (k: string, i: 0 | 1, v: string) => setHours((h) => { const cur = h[k] || ['10:00', '17:00']; const n: [string, string] = [cur[0], cur[1]]; n[i] = v; return { ...h, [k]: n }; });

  const save = async () => {
    setState('saving');
    const clean: Record<string, [string, string]> = {};
    for (const [k] of DAYS) { const v = hours[k]; if (v && v[0] < v[1]) clean[k] = v; }
    const { error } = await createSupabaseBrowserClient().from('agents').update({ viewing_hours: Object.keys(clean).length ? clean : null, viewing_slot_minutes: mins }).eq('id', agencyId);
    setState(error ? 'error' : 'saved');
    if (!error) router.refresh();
  };

  return (
    <section className="h-fit border-t pt-5 ag-rule">
      <h2 className="ag-display text-xl font-semibold text-slate-900">Online booking times</h2>
      <p className="mt-1 text-xs text-slate-500">Choose when buyers can ask for a viewing from a listing. They pick a free time and you confirm it. Leave every day off to take plain requests instead.</p>
      <ul className="mt-3 space-y-1.5">
        {DAYS.map(([k, label]) => {
          const v = hours[k];
          return (
            <li key={k} className="flex items-center gap-2 text-sm">
              <label className="flex w-28 items-center gap-2 text-slate-800"><input type="checkbox" checked={!!v} onChange={(e) => toggle(k, e.target.checked)} /> {label}</label>
              {v ? (
                <span className="flex items-center gap-1.5">
                  <input aria-label={`${label} from`} type="time" className={input} value={v[0]} onChange={(e) => set(k, 0, e.target.value)} />
                  <span className="text-slate-400">to</span>
                  <input aria-label={`${label} until`} type="time" className={input} value={v[1]} onChange={(e) => set(k, 1, e.target.value)} />
                </span>
              ) : <span className="text-xs text-slate-400">Closed</span>}
            </li>
          );
        })}
      </ul>
      <label className="mt-3 block text-xs font-semibold text-slate-600">Length of each viewing
        <select className={`${input} ml-2`} value={mins} onChange={(e) => setMins(Number(e.target.value))}>{[20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select>
      </label>
      <button type="button" onClick={save} disabled={state === 'saving'} className="mt-3 w-full rounded-[3px] ag-btn px-3 py-2 text-sm disabled:opacity-60">{state === 'saving' ? 'Saving…' : 'Save booking times'}</button>
      {state === 'saved' && <p className="mt-2 text-xs text-emerald-700">Saved. Buyers can now book these times.</p>}
      {state === 'error' && <p className="mt-2 text-xs text-red-600">Could not save. Please try again.</p>}
    </section>
  );
}
