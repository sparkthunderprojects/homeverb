'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

/** Asks the concierge job what it would send right now (dry run: sends and saves nothing). */
export function ConciergeRun() {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function run(dry: boolean) {
    setBusy(true); setMsg('');
    try {
      const { data: { session } } = await createSupabaseBrowserClient().auth.getSession();
      const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const r = await fetch(`${base}/functions/v1/homeverb-concierge?${dry ? 'dry=1&' : ''}brief=${dry ? '1' : '0'}`, { method: 'POST', headers: { Authorization: `Bearer ${session?.access_token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '', 'content-type': 'application/json' }, body: '{}' });
      const j = await r.json();
      if (j.error || j.skipped) setMsg(j.error || j.skipped);
      else setMsg(dry ? (j.would?.length ? `Would send ${j.would.length}: ${j.would.join('; ')}` : 'Nothing is due to be sent right now.') : `Done. Sent ${j.sent}, previews ${j.preview}, failed ${j.errors}.`);
    } catch { setMsg('Could not reach the job.'); }
    setBusy(false);
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={busy} onClick={() => run(true)} className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">Check what is due (sends nothing)</button>
      <button type="button" disabled={busy} onClick={() => run(false)} className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">Run the daily job now</button>
      {msg && <span role="status" className="text-sm text-slate-700">{msg}</span>}
    </div>
  );
}
