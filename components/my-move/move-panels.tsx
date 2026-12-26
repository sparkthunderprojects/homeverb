'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { MOVE_STAGES, MOVE_ITEMS } from '@/lib/my-move';

export function MoveStage({ userId, stage: s0 }: { userId: string; stage: string }) {
  const [stage, setStage] = useState(s0);
  const [err, setErr] = useState('');
  const idx = Math.max(0, MOVE_STAGES.findIndex((s) => s.key === stage));
  const pick = async (key: string) => {
    const prev = stage;
    setStage(key); setErr('');
    const { error } = await createSupabaseBrowserClient().from('my_move').upsert({ user_id: userId, stage: key, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) { setStage(prev); setErr('Could not save that. Please try again.'); }
  };
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6" aria-labelledby="mm-stage">
      <h2 id="mm-stage" className="text-sm font-semibold uppercase tracking-wide text-slate-500">Where you are</h2>
      <ol className="mt-4 grid grid-cols-7 gap-1">
        {MOVE_STAGES.map((s, i) => (
          <li key={s.key} className="min-w-0">
            <button type="button" onClick={() => pick(s.key)} aria-current={i === idx ? 'step' : undefined} className="group block w-full text-center">
              <span className="relative block h-4">
                <span className={`absolute left-0 right-0 top-1.5 h-[3px] ${i <= idx ? 'bg-[#124E50]' : 'bg-slate-200'}`} />
                <span className={`absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full border-2 ${i < idx ? 'border-[#124E50] bg-[#124E50]' : i === idx ? 'border-[#124E50] bg-white ring-4 ring-teal-100' : 'border-slate-300 bg-white'}`} />
              </span>
              <span className={`mt-2 block text-[11px] leading-tight sm:text-sm ${i === idx ? 'font-bold text-[#124E50]' : 'text-slate-500 group-hover:text-slate-800'}`}>{s.label}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-slate-500">You choose the stage yourself. Homeverb only knows what you tell it and what agents record on your offers.</p>
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
    </section>
  );
}

export function MoveChecklist({ userId, done: d0 }: { userId: string; done: string[] }) {
  const [done, setDone] = useState<string[]>(d0);
  const [err, setErr] = useState('');
  const toggle = async (key: string) => {
    const prev = done;
    const next = done.includes(key) ? done.filter((k) => k !== key) : [...done, key];
    setDone(next); setErr('');
    const { error } = await createSupabaseBrowserClient().from('my_move').upsert({ user_id: userId, done: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) { setDone(prev); setErr('Could not save that. Please try again.'); }
  };
  const n = MOVE_ITEMS.filter((i) => done.includes(i.key)).length;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6" aria-labelledby="mm-list">
      <h2 id="mm-list" className="text-lg font-bold text-slate-900">Your list</h2>
      <p className="mt-1 text-sm text-slate-500">Tick things off as you go. This is a general list, not advice.</p>
      <ul className="mt-3 divide-y divide-slate-100">
        {MOVE_ITEMS.map((i) => {
          const on = done.includes(i.key);
          return (
            <li key={i.key} className="flex items-start gap-3 py-3">
              <button type="button" role="checkbox" aria-checked={on} aria-label={i.title} onClick={() => toggle(i.key)} className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[3px] border-[1.5px] ${on ? 'border-[#124E50] bg-[#124E50] text-white' : 'border-slate-400 bg-white'}`}>{on && <Check className="h-3 w-3" strokeWidth={3} />}</button>
              <div className="min-w-0">
                <p className={`text-sm font-semibold ${on ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{i.title}</p>
                {i.links.length > 0 && <p className="mt-0.5 text-sm">{i.links.map((l, k) => <span key={l.href}>{k > 0 && ' · '}<Link href={l.href} className="text-teal-700 hover:underline">{l.label}</Link></span>)}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 h-1.5 rounded bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={MOVE_ITEMS.length} aria-valuenow={n}><div className="h-1.5 rounded bg-[#124E50]" style={{ width: `${(n / MOVE_ITEMS.length) * 100}%` }} /></div>
      <p className="mt-1 text-xs text-slate-500">{n} of {MOVE_ITEMS.length} done</p>
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
    </section>
  );
}
