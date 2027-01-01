'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { parseArea } from '@/lib/trade-list';

const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#124E50] focus:ring-2 focus:ring-[#124E50]/20';
const label = 'block text-[12.5px] font-semibold text-slate-700';
const btn = 'rounded-[3px] border border-slate-300 px-3 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60';

export function NewRepairLink() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const area = parseArea(String(f.get('postcode') || ''));
    if (!/^[A-Z]{1,2}[0-9][A-Z0-9]?$/.test(area.outcode)) { setErr('Enter the postcode or postcode district of the home, for example LS6 2AB.'); return; }
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().schema('traderverb').rpc('agent_repair_link_create', { p_label: String(f.get('label')), p_outcode: area.outcode });
    setBusy(false);
    if (error) { setErr(error.message.length < 160 ? error.message : 'Could not make the link.'); return; }
    (e.target as HTMLFormElement).reset();
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="space-y-3.5 rounded-[3px] border border-slate-200 bg-white p-5">
      <h2 className="text-[15px] font-bold text-slate-900">Make a link for a home</h2>
      <label className={label}>Address
        <input name="label" required minLength={3} maxLength={200} placeholder="Flat 2, 12 Acre Road, Leeds" className={`${field} mt-1.5 font-normal`} />
      </label>
      <label className={label}>Postcode
        <input name="postcode" required maxLength={9} placeholder="LS6 2AB" className={`${field} mt-1.5 font-normal`} />
      </label>
      {err && <p role="alert" className="rounded-[3px] border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      <button disabled={busy} className="w-full rounded-[3px] bg-[#124E50] px-4 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">{busy ? 'Making…' : 'Make link'}</button>
    </form>
  );
}

export function LinkActions({ id, url }: { id: string; url: string }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  async function copy() { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt('Copy this link', url); } }
  async function off() {
    if (!window.confirm('Turn this link off? Tenants who open it will see that it is no longer in use.')) return;
    setBusy(true);
    await createSupabaseBrowserClient().schema('traderverb').rpc('agent_repair_link_off', { p_link: id });
    setBusy(false); router.refresh();
  }
  return (
    <span className="flex flex-wrap gap-2">
      <button type="button" onClick={copy} className={btn}>{copied ? 'Copied' : 'Copy link'}</button>
      <button type="button" onClick={off} disabled={busy} className={btn}>Turn off</button>
    </span>
  );
}

export function DismissReport({ id, undo }: { id: string; undo?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    await createSupabaseBrowserClient().schema('traderverb').rpc('agent_repair_set', { p_report: id, p_status: undo ? 'new' : 'dismissed' });
    setBusy(false); router.refresh();
  }
  return <button type="button" onClick={go} disabled={busy} className={btn}>{undo ? 'Put back' : 'Dismiss'}</button>;
}
