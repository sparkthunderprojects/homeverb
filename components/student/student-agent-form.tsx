'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';

export function StudentAgentForm({ agentId, initial }: { agentId: string; initial: { student_lets: boolean; pbsa: boolean } }) {
  const sb = createSupabaseBrowserClient();
  const [on, setOn] = useState(initial.student_lets);
  const [pbsa, setPbsa] = useState(initial.pbsa);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { error } = await sb.from('agents').update({ student_lets: on, pbsa: on ? pbsa : false }).eq('id', agentId);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: 'Could not save. Please try again.' });
    bumpPublicData();
    setMsg({ ok: true, text: on ? 'Saved. You can now add student listings.' : 'Saved. Student listings are switched off for your agency.' });
  };
  return (
    <form onSubmit={save} className="space-y-4">
      {msg && <p className={`rounded-lg px-4 py-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-700" checked={on} onChange={(e) => setOn(e.target.checked)} />
        <span><span className="block font-semibold text-slate-900">We let to students</span><span className="block text-sm text-slate-600">Add student houses and individual rooms. They show in the Student section and in the normal rent search.</span></span>
      </label>
      {on && (
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-700" checked={pbsa} onChange={(e) => setPbsa(e.target.checked)} />
          <span><span className="block font-semibold text-slate-900">We run purpose-built student accommodation (PBSA)</span><span className="block text-sm text-slate-600">List a building once, then add each room type with its weekly rent and how many are free.</span></span>
        </label>
      )}
      <button disabled={busy} className="rounded-lg bg-[#124E50] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
