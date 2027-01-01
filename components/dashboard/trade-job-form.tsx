'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { NEEDED, TRADE_LIST, parseArea } from '@/lib/trade-list';

const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#124E50] focus:ring-2 focus:ring-[#124E50]/20';
const label = 'block text-[12.5px] font-semibold text-slate-700';

/** Post a job for tradespeople on the Contractor profile to apply for. The address stays private until a tradesperson is chosen. */
export type JobPrefill = { inviteId?: string; inviteName?: string; trade?: string; area?: string; town?: string; title?: string; description?: string; address?: string; reportId?: string };
export function TradeJobForm({ prefill = {} }: { prefill?: JobPrefill }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [batch, setBatch] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const area = parseArea(String(f.get('area') || ''));
    if (!/^[A-Z]{1,2}[0-9][A-Z0-9]?$/.test(area.outcode)) { setErr('Enter the postcode or postcode district of the home, for example LS6 or LS6 2AB.'); return; }
    setBusy(true); setErr('');
    const common = {
      p_trade: String(f.get('trade')), p_title: String(f.get('title')), p_description: String(f.get('description')), p_outcode: area.outcode,
      p_town: String(f.get('town') || ''), p_needed: String(f.get('needed')), p_invite: prefill.inviteId ?? null,
    };
    const sb = createSupabaseBrowserClient().schema('traderverb');
    const { data, error } = batch
      ? await sb.rpc('agent_post_batch', { ...common, p_addresses: String(f.get('addresses') || '') })
      : await sb.rpc('agent_post_job', { ...common, p_address: String(f.get('address') || '') });
    if (!error && prefill.reportId) await sb.rpc('agent_repair_set', { p_report: prefill.reportId, p_status: 'sent', p_job: data });
    setBusy(false);
    if (error) { setErr(error.message.length < 160 ? error.message : 'Could not post the job. Check each field and try again.'); return; }
    (e.target as HTMLFormElement).reset();
    setBatch(false);
    router.push(`/dashboard/trade-jobs?job=${data}`);
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="space-y-3.5 rounded-[3px] border border-slate-200 bg-white p-5">
      <h2 className="text-[15px] font-bold text-slate-900">{prefill.inviteId ? 'Send a job to one tradesperson' : 'Post a job'}</h2>
      {prefill.reportId && <p className="rounded-[3px] bg-slate-50 p-3 text-[13px] text-slate-700">From a tenant report. Check the wording first. Tenant names and phone numbers are not included.</p>}
      {prefill.inviteId && <p className="rounded-[3px] bg-emerald-50 p-3 text-[13px] text-emerald-900">This job goes only to <b>{prefill.inviteName || 'this tradesperson'}</b>. Nobody else can see it. <a href="/dashboard/trade-jobs" className="font-semibold underline underline-offset-4">Post to everyone instead</a></p>}
      <label className={label}>Trade
        <select name="trade" required defaultValue={prefill.trade ?? ''} key={prefill.trade} className={`${field} mt-1.5 font-normal`}>
          <option value="" disabled>Choose a trade</option>
          {TRADE_LIST.map(([s, n]) => <option key={s} value={s}>{n}</option>)}
        </select>
      </label>
      <label className={label}>Job title
        <input name="title" required minLength={3} maxLength={100} defaultValue={prefill.title} placeholder="Leaking radiator valve" className={`${field} mt-1.5 font-normal`} />
      </label>
      <label className={label}>What needs doing
        <textarea name="description" required minLength={10} maxLength={2000} rows={4} defaultValue={prefill.description} placeholder="Describe the work. Do not include tenant names or phone numbers." className={`${field} mt-1.5 font-normal`} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>Postcode
          <input name="area" required maxLength={9} defaultValue={prefill.area} placeholder="LS6 2AB or LS6" className={`${field} mt-1.5 font-normal`} />
        </label>
        <label className={label}>Town (optional)
          <input name="town" maxLength={80} defaultValue={prefill.town} placeholder="Leeds" className={`${field} mt-1.5 font-normal`} />
        </label>
      </div>
      <label className={label}>When is it needed
        <select name="needed" defaultValue="week" className={`${field} mt-1.5 font-normal`}>{Object.entries(NEEDED).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </label>
      <label className="flex items-start gap-2 text-[13px] text-slate-700">
        <input type="checkbox" checked={batch} onChange={(e) => setBatch(e.target.checked)} className="mt-0.5" />
        <span><b>This covers several properties</b>, such as annual gas safety checks. Tradespeople quote a price per property.</span>
      </label>
      {batch ? (
        <label className={label}>Addresses, one per line (2 to 200)
          <textarea name="addresses" required rows={6} maxLength={20000} placeholder={'Flat 1, 12 Acre Road\nFlat 2, 12 Acre Road'} className={`${field} mt-1.5 font-normal`} />
          <span className="mt-1 block text-[12px] font-normal text-slate-500">Use the postcode of the main area above. The list is shown only to the tradesperson you choose.</span>
        </label>
      ) : (
        <label className={label}>Full address (optional)
          <input name="address" maxLength={300} defaultValue={prefill.address} placeholder="Only shown to the tradesperson you choose" className={`${field} mt-1.5 font-normal`} />
        </label>
      )}
      {err && <p role="alert" className="rounded-[3px] border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      <button disabled={busy} className="w-full rounded-[3px] bg-[#124E50] px-4 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">{busy ? 'Posting…' : prefill.inviteId ? 'Send job' : batch ? 'Post batch' : 'Post job'}</button>
      <p className="text-xs text-slate-500">Only the trade, area and description are shown to tradespeople. The exact address is shared only with the one you choose.</p>
    </form>
  );
}

/** Choose a tradesperson (closing the job) or close it without choosing. */
export function CloseJobButton({ jobId, traderId, text, alt }: { jobId: string; traderId?: string; text: string; alt?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    if (!window.confirm(traderId ? 'Mark this tradesperson as chosen? The job will close and they will see the address.' : 'Close this job without choosing anyone?')) return;
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().schema('traderverb').rpc('agent_close_job', { p_job: jobId, p_chosen: traderId ?? null });
    setBusy(false);
    if (error) { setErr('Could not update the job.'); return; }
    router.refresh();
  }
  return (
    <>
      <button type="button" onClick={go} disabled={busy} className={`rounded-[3px] px-3 py-2 text-[13px] font-semibold disabled:opacity-60 ${alt ? 'border border-slate-300 text-slate-700 hover:bg-slate-50' : 'border border-[#124E50] text-[#124E50] hover:bg-[#124E50]/5'}`}>{text}</button>
      {err && <span className="text-xs text-red-700">{err}</span>}
    </>
  );
}

/** The agent confirms the chosen tradesperson did the job. Profiles count these as jobs completed through Homeverb. */
export function CompleteJobButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    if (!window.confirm('Confirm the chosen tradesperson completed this job? It adds to the number of jobs completed shown on their profile.')) return;
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().schema('traderverb').rpc('agent_complete_job', { p_job: jobId });
    setBusy(false);
    if (error) { setErr('Could not update the job.'); return; }
    router.refresh();
  }
  return (<><button type="button" onClick={go} disabled={busy} className="rounded-[3px] bg-[#124E50] px-3 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-60">Confirm job completed</button>{err && <span className="text-xs text-red-700">{err}</span>}</>);
}
