'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';
import { COMMERCIAL_SERVICES, COMMERCIAL_USES } from '@/lib/commercial';

export function CommercialAgentForm({ agentId, initial }: { agentId: string; initial: { commercial: boolean; uses: string[]; services: string[]; rics: boolean } }) {
  const sb = createSupabaseBrowserClient();
  const [on, setOn] = useState(initial.commercial);
  const [uses, setUses] = useState<string[]>(initial.uses);
  const [services, setServices] = useState<string[]>(initial.services);
  const [rics, setRics] = useState(initial.rics);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await sb.from('agents').update({ commercial: on, commercial_uses: uses, commercial_services: services, commercial_rics: on ? rics : false }).eq('id', agentId);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: 'Could not save. Please try again.' });
    bumpPublicData();
    setMsg({ ok: true, text: on ? 'Saved. Your agency now appears in the commercial agent search.' : 'Saved. Your agency is not shown in the commercial agent search.' });
  };

  const box = 'flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700';
  return (
    <form onSubmit={save} className="space-y-6">
      {msg && <p className={`rounded-lg px-4 py-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-700" checked={on} onChange={(e) => setOn(e.target.checked)} />
        <span><span className="block font-semibold text-slate-900">We handle commercial property</span><span className="block text-sm text-slate-600">Show our agency in the commercial agent search. You can switch this off at any time.</span></span>
      </label>
      {on && (<>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Property types we handle</h2>
          <div className="grid gap-2 sm:grid-cols-2">{COMMERCIAL_USES.map((u) => <label key={u.value} className={box}><input type="checkbox" className="accent-teal-700" checked={uses.includes(u.value)} onChange={() => toggle(uses, setUses, u.value)} />{u.label}</label>)}</div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Services we offer</h2>
          <div className="grid gap-2 sm:grid-cols-2">{COMMERCIAL_SERVICES.map((u) => <label key={u.value} className={box}><input type="checkbox" className="accent-teal-700" checked={services.includes(u.value)} onChange={() => toggle(services, setServices, u.value)} />{u.label}</label>)}</div>
        </section>
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-700" checked={rics} onChange={(e) => setRics(e.target.checked)} />
          <span><span className="block font-semibold text-slate-900">Show &ldquo;RICS member&rdquo;</span><span className="block text-sm text-slate-600">Optional. It appears as stated by you. Homeverb does not check it, so only tick it if it is true.</span></span>
        </label>
      </>)}
      <button disabled={busy} className="rounded-lg bg-[#124E50] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
