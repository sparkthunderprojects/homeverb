'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { REPAIR_KINDS } from '@/lib/repairs';

const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2.5 text-[15px] text-slate-900 outline-none focus:border-[#124E50] focus:ring-2 focus:ring-[#124E50]/20';
const label = 'block text-sm font-semibold text-slate-800';

/** The tenant's report form. No account is needed. The report goes to the letting agent only. */
export function RepairForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().schema('traderverb').rpc('repair_report_submit', {
      p_token: token, p_category: String(f.get('category')), p_description: String(f.get('description')),
      p_name: String(f.get('name') || ''), p_phone: String(f.get('phone') || ''), p_access: String(f.get('access') || ''),
    });
    setBusy(false);
    if (error) { setErr(error.message.length < 160 ? error.message : 'Could not send the report. Try again in a minute.'); return; }
    setDone(true);
  }
  if (done) return <p role="status" className="rounded-[3px] border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">Thank you. Your report has gone to your letting agent. They will be in touch about what happens next.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <label className={label}>What is it about
        <select name="category" required defaultValue="" className={`${field} mt-1.5 font-normal`}>
          <option value="" disabled>Choose one</option>
          {REPAIR_KINDS.map(([k]) => <option key={k}>{k}</option>)}
        </select>
      </label>
      <label className={label}>What is wrong
        <textarea name="description" required minLength={10} maxLength={2000} rows={5} placeholder="Where in the home it is, what you can see or hear, and when it started." className={`${field} mt-1.5 font-normal`} />
      </label>
      <label className={label}>Your name
        <input name="name" maxLength={100} autoComplete="name" className={`${field} mt-1.5 font-normal`} />
      </label>
      <label className={label}>Phone number
        <input name="phone" maxLength={30} inputMode="tel" autoComplete="tel" className={`${field} mt-1.5 font-normal`} />
      </label>
      <label className={label}>When can someone get in (optional)
        <input name="access" maxLength={300} placeholder="Weekdays after 5pm, or ring first" className={`${field} mt-1.5 font-normal`} />
      </label>
      {err && <p role="alert" className="rounded-[3px] border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      <button disabled={busy} className="w-full rounded-[3px] bg-[#124E50] px-4 py-3 text-[15px] font-semibold text-white hover:opacity-90 disabled:opacity-60">{busy ? 'Sending…' : 'Send report'}</button>
    </form>
  );
}
