'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';

const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

export function ScheduleBox({ id, status, publishAt, withdrawAt }: { id: string; status: string; publishAt: string | null; withdrawAt: string | null }) {
  const [pub, setPub] = useState(toLocal(publishAt));
  const [wd, setWd] = useState(toLocal(withdrawAt));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const router = useRouter();
  const save = async (clear = false) => {
    setBusy(true); setMsg('');
    const p = clear ? null : pub ? new Date(pub).toISOString() : null;
    const w = clear ? null : wd ? new Date(wd).toISOString() : null;
    if (p && new Date(p).getTime() <= Date.now()) { setBusy(false); return setMsg('Choose a go-live time in the future, or use Edit to publish now.'); }
    const { error } = await createSupabaseBrowserClient().rpc('schedule_listing', { p_id: id, p_publish: p, p_withdraw: w });
    setBusy(false);
    if (error) return setMsg(error.message || 'Could not save that.');
    if (clear) { setPub(''); setWd(''); }
    setMsg('Saved.'); bumpPublicData(); router.refresh();
  };
  return (
    <section className="border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}>
      <h2 className="font-semibold text-slate-900">Go-live and withdraw dates</h2>
      <p className="mt-1 text-sm text-slate-600">{status === 'scheduled' ? 'This home is not public yet. It goes live at the time below.' : 'Set a time for this home to go live, and optionally a time to withdraw it. Times are checked every 15 minutes.'}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
        <label>Go live<input type="datetime-local" value={pub} onChange={(e) => setPub(e.target.value)} className="mt-1 block w-full border border-slate-300 px-2 py-1.5" style={{ borderRadius: 3 }} /></label>
        <label>Withdraw automatically (optional)<input type="datetime-local" value={wd} onChange={(e) => setWd(e.target.value)} className="mt-1 block w-full border border-slate-300 px-2 py-1.5" style={{ borderRadius: 3 }} /></label>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button onClick={() => save()} disabled={busy} className="bg-[#124E50] px-3 py-1.5 text-sm font-semibold text-white" style={{ borderRadius: 3 }}>Save dates</button>
        {(publishAt || withdrawAt) && <button onClick={() => save(true)} disabled={busy} className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700" style={{ borderRadius: 3 }}>Clear dates</button>}
        {msg && <span className="text-sm text-slate-600">{msg}</span>}
      </div>
    </section>
  );
}
