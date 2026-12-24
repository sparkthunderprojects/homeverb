'use client';

import { bumpPublicData } from '@/lib/revalidate';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Check = { found: boolean; name?: string | null; status?: string | null; statusDate?: string | null; mortgagePermission?: boolean | null; permissions?: string[] };

export function BrokerStatusButtons({ id, status, frn }: { id: string; status: string; frn?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState<'rejected' | 'suspended' | null>(null);
  const [check, setCheck] = useState<Check | null>(null);
  const [emailed, setEmailed] = useState('');
  const sb = () => createSupabaseBrowserClient();

  const act = async (next: string, why: string | null) => {
    setBusy(true); setErr(''); setEmailed('');
    const { error } = await sb().rpc('admin_set_broker_status', { p_id: id, p_status: next, p_note: why });
    if (error) { setErr('Could not update.'); setBusy(false); return; }
    bumpPublicData(); setAsking(null); setNote('');
    // The status is already saved. The email is best effort and the admin is told if it did not go.
    const r = await sb().functions.invoke('homeverb-broker-email', { body: { kind: 'verification', id } });
    const code = (r.data as any)?.error;
    setEmailed(r.data?.ok ? 'Email sent to the firm.' : code === 'not_configured' ? 'Saved. No email sent: email is not switched on yet.' : code === 'no_email' ? 'Saved. No email sent: the firm has no email address.' : 'Saved. The email did not send.');
    router.refresh();
    setBusy(false);
  };

  const lookUp = async () => {
    if (!frn) return;
    setBusy(true); setErr(''); setCheck(null);
    const r = await sb().functions.invoke('homeverb-fca-check', { body: { frn } });
    const code = (r.data as any)?.error;
    if (r.data?.found !== undefined) setCheck(r.data as Check);
    else setErr(code === 'not_configured' ? 'The FCA lookup needs its API key added first. Use the Register link instead.' : 'The FCA Register could not be reached. Use the Register link instead.');
    setBusy(false);
  };

  const btn = 'rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60';
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {frn && <button type="button" disabled={busy} onClick={lookUp} className={`${btn} border border-slate-300 bg-white text-slate-800`}>Check FCA Register</button>}
        {status !== 'approved' && <button disabled={busy} onClick={() => act('approved', null)} className={`${btn} bg-teal-700 text-white`}>Approve</button>}
        {status === 'pending' && <button disabled={busy} onClick={() => setAsking('rejected')} className={`${btn} border border-slate-300 bg-white text-slate-800`}>Reject</button>}
        {status === 'approved' && <button disabled={busy} onClick={() => setAsking('suspended')} className={`${btn} border border-red-300 bg-white text-red-700`}>Suspend</button>}
      </div>
      {asking && (
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-600">Reason (the firm will see this)
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-sm font-normal" placeholder="For example: the FCA number does not match the firm name" />
          </label>
          <div className="flex gap-2">
            <button disabled={busy || !note.trim()} onClick={() => act(asking, note.trim())} className={`${btn} bg-red-700 text-white`}>{asking === 'rejected' ? 'Reject and email' : 'Suspend and email'}</button>
            <button disabled={busy} onClick={() => { setAsking(null); setNote(''); }} className={`${btn} border border-slate-300 bg-white text-slate-800`}>Cancel</button>
          </div>
        </div>
      )}
      {check && (
        <p className="max-w-xs text-xs text-slate-700">
          {!check.found ? 'The FCA Register has no firm with this number.' : <>Register says: <b>{check.name || 'name not shown'}</b>, status {check.status || 'not shown'}{check.mortgagePermission === true ? ', mortgage permissions found.' : check.mortgagePermission === false ? ', no mortgage permission found.' : ', permissions could not be read.'} Compare the name with the firm before approving.</>}
        </p>
      )}
      {emailed && <p role="status" className="text-xs text-slate-600">{emailed}</p>}
      {err && <p className="text-xs text-red-700">{err}</p>}
    </div>
  );
}
