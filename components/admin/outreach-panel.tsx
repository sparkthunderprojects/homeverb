'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Tpl = { id: string; subject: string; body: string; approved_at: string | null };

export function OutreachPanel({ tpl, enabled, ready, eligible }: { tpl: Tpl; enabled: boolean; ready: string[]; eligible: number }) {
  const sb = () => createSupabaseBrowserClient();
  const [subject, setSubject] = useState(tpl.subject);
  const [body, setBody] = useState(tpl.body);
  const [approved, setApproved] = useState(!!tpl.approved_at);
  const [testTo, setTestTo] = useState('');
  const [count, setCount] = useState(10);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true); setMsg('');
    const { error } = await sb().from('outreach_templates').update({ subject, body, approved_at: approved ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('id', tpl.id);
    setBusy(false);
    setMsg(error ? 'Could not save.' : approved ? 'Saved and approved. Changing the wording later un-approves it only if you untick the box.' : 'Saved. Not approved, so batches cannot send yet.');
  }
  async function call(mode: 'test' | 'batch') {
    setBusy(true); setMsg('');
    const { data, error } = await sb().functions.invoke('homeverb-outreach-send', { body: { mode, to: testTo.trim() || undefined, count } });
    setBusy(false);
    if (error) {
      let m = 'Could not send.';
      try { const j = await (error as any).context?.json?.(); if (j?.error) m = j.error; } catch {}
      return setMsg(m);
    }
    setMsg((data as any)?.error || (mode === 'test' ? `Test sent to ${(data as any)?.to}.` : `Sent ${(data as any)?.sent ?? 0}, failed ${(data as any)?.failed ?? 0}.${(data as any)?.lastError ? ' ' + (data as any).lastError : ''}`));
  }
  const field = 'w-full rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm';
  const preview = body.replace(/\{\{agency_name\}\}/g, 'Sample Estate Agents').replace(/\{\{page_url\}\}/g, 'https://homeverb.co.uk/estate-agents/sample-estate-agents').replace(/\{\{city\}\}/g, 'Newbury');
  return (
    <div className="space-y-6">
      <section className="border border-slate-200 bg-white p-4">
        <h2 className="text-base font-semibold text-slate-900">The email</h2>
        <p className="mb-3 text-xs text-slate-500">You can use {'{{agency_name}}'}, {'{{page_url}}'} and {'{{city}}'}. Every email gets your footer and an opt-out link added automatically.</p>
        <label className="block text-xs font-semibold text-slate-600">Subject<input className={`${field} mt-1 font-normal`} value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
        <label className="mt-3 block text-xs font-semibold text-slate-600">Message<textarea rows={11} className={`${field} mt-1 font-normal`} value={body} onChange={(e) => setBody(e.target.value)} /></label>
        <details className="mt-3 text-sm"><summary className="cursor-pointer text-xs font-semibold text-slate-600">Preview with a sample agency</summary><pre className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-3 text-xs text-slate-800">{preview}</pre></details>
        <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={approved} onChange={(e) => setApproved(e.target.checked)} /> I have read this wording and approve it for sending (get it checked first if you are unsure about the rules for business emails).</label>
        <div className="mt-3"><button type="button" disabled={busy} onClick={save} className="bg-[#124E50] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Save email</button></div>
      </section>
      <section className="border border-slate-200 bg-white p-4">
        <h2 className="text-base font-semibold text-slate-900">Send</h2>
        <p className="mt-1 text-sm text-slate-600">{eligible.toLocaleString('en-GB')} branches could be written to now: unclaimed, with a business-style address, not opted out, not already written to.</p>
        <p className="mt-1 text-sm">{enabled ? <span className="font-semibold text-emerald-700">Sending is switched on.</span> : <span className="font-semibold text-amber-700">Sending is switched off.</span>} {ready.length > 0 && <span className="text-slate-600">Still needed: {ready.join('; ')}.</span>}</p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-xs font-semibold text-slate-600">Test address (blank is you)<input className={`${field} mt-1 w-64 font-normal`} value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@example.com" /></label>
          <button type="button" disabled={busy} onClick={() => call('test')} className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">Send me a test</button>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="text-xs font-semibold text-slate-600">Batch size (max 25)<input type="number" min={1} max={25} className={`${field} mt-1 w-24 font-normal`} value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} /></label>
          <button type="button" disabled={busy || !enabled || !approved} onClick={() => call('batch')} className="bg-[#124E50] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-40">Send next batch</button>
        </div>
        {msg && <p role="status" className="mt-3 text-sm text-slate-800">{msg}</p>}
      </section>
    </div>
  );
}
