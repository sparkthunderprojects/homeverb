'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const alt = 'inline-flex items-center rounded-[3px] border border-[#124E50] px-3 py-2 text-[13px] font-semibold text-[#124E50] hover:bg-[#124E50]/5 disabled:opacity-60';

/** Adds or removes a tradesperson from the agency's private list of regulars. Only the agency sees it. */
export function ShortlistButton({ traderId, on }: { traderId: string; on: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().schema('traderverb').rpc('agent_shortlist_set', { p_trader: traderId, p_on: !on, p_note: '' });
    setBusy(false);
    if (error) { setErr('Could not update your list.'); return; }
    router.refresh();
  }
  return (<><button type="button" onClick={go} disabled={busy} aria-pressed={on} className={alt}>{on ? 'Remove from our regulars' : 'Add to our regulars'}</button>{err && <span className="text-xs text-red-700">{err}</span>}</>);
}

/** On the profile page: add to regulars with a private note the agent's colleagues can read. */
export function ShortlistPanel({ traderId, on, note }: { traderId: string; on: boolean; note: string }) {
  const router = useRouter();
  const [text, setText] = useState(note);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function save(next: boolean) {
    setBusy(true); setMsg('');
    const { error } = await createSupabaseBrowserClient().schema('traderverb').rpc('agent_shortlist_set', { p_trader: traderId, p_on: next, p_note: next ? text : '' });
    setBusy(false);
    if (error) { setMsg('Could not save. Try again.'); return; }
    if (!next) setText('');
    setMsg(next ? 'Saved to your regulars.' : 'Removed.');
    router.refresh();
  }
  return (
    <div className="space-y-2">
      <label className="block text-[12.5px] font-semibold text-slate-700">Private note
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={300} rows={2} placeholder="For example: quick on callouts, ask for Dave" className="mt-1.5 w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-[#124E50] focus:ring-2 focus:ring-[#124E50]/20" />
      </label>
      <button type="button" onClick={() => save(true)} disabled={busy} className={`${alt} w-full justify-center`}>{on ? 'Save note' : 'Add to our regulars'}</button>
      {on && <button type="button" onClick={() => save(false)} disabled={busy} className="w-full text-center text-[13px] font-semibold text-slate-600 underline underline-offset-4">Remove from our regulars</button>}
      {msg && <p role="status" className="text-xs text-slate-600">{msg}</p>}
      <p className="text-xs text-slate-500">Only your agency can see your regulars and notes.</p>
    </div>
  );
}
