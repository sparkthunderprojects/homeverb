'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type S = { digest: boolean; reminders: boolean; feedback: boolean };
const ROWS: { k: keyof S; t: string; d: string }[] = [
  { k: 'digest', t: 'Weekly summary to the agency', d: 'Every Monday morning, one email to your agency address with new enquiries, unanswered enquiries, viewings in the next 7 days, new offers and live homes.' },
  { k: 'reminders', t: 'Viewing reminders to visitors', d: 'The day before a booked viewing, the person who booked gets an email with the address and time. Replies come to your agency email.' },
  { k: 'feedback', t: 'Feedback request after a viewing', d: 'The day after a viewing, the visitor gets a short email asking what they thought. Replies come to your agency email.' },
];

export function EmailSwitches({ initial }: { initial: S }) {
  const [s, setS] = useState(initial);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);
  const flip = async (k: keyof S) => {
    const next = { ...s, [k]: !s[k] };
    setS(next); setErr(''); setSaved(false);
    const { error } = await createSupabaseBrowserClient().rpc('set_agency_emails', { p_digest: next.digest, p_reminders: next.reminders, p_feedback: next.feedback });
    if (error) { setS(s); setErr('Could not save that. Only the owner or a manager can change these.'); } else setSaved(true);
  };
  return (
    <div>
      <ul className="divide-y divide-slate-200 border border-slate-200 bg-white" style={{ borderRadius: 3 }}>
        {ROWS.map((r) => (
          <li key={r.k} className="flex items-start gap-4 p-4">
            <div className="flex-1"><p className="font-semibold text-slate-900">{r.t}</p><p className="mt-0.5 text-sm text-slate-600">{r.d}</p></div>
            <button onClick={() => flip(r.k)} className={s[r.k] ? 'border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700' : 'bg-[#124E50] px-3 py-1.5 text-sm font-semibold text-white'} style={{ borderRadius: 3 }}>{s[r.k] ? 'Switch off' : 'Switch on'}</button>
          </li>
        ))}
      </ul>
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
      {saved && <p className="mt-2 text-sm text-slate-600">Saved.</p>}
    </div>
  );
}
