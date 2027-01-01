'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { ANALYTICS_KEY, parseAnalyticsId } from '@/lib/analytics';

export function AnalyticsManager({ currentId }: { currentId: string | null }) {
  const [active, setActive] = useState(currentId);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    const id = parseAnalyticsId(code);
    if (!id) { setMsg({ ok: false, text: 'No Google Analytics ID found. It starts with G- (Analytics) or GTM- (Tag Manager). Paste the whole snippet or just the ID.' }); return; }
    setBusy(true); setMsg(null);
    const supabase = createSupabaseBrowserClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('site_settings').upsert({ key: ANALYTICS_KEY, value: id, updated_by: user?.id ?? null }, { onConflict: 'key' });
    setBusy(false);
    if (error) { setMsg({ ok: false, text: 'Could not save. Try again.' }); return; }
    setActive(id); setCode('');
    setMsg({ ok: true, text: `Saved ${id}.` });
  }
  async function remove() {
    if (!window.confirm('Remove Google Analytics from the site?')) return;
    setBusy(true); setMsg(null);
    const { error } = await createSupabaseBrowserClient().from('site_settings').delete().eq('key', ANALYTICS_KEY);
    setBusy(false);
    if (error) { setMsg({ ok: false, text: 'Could not remove it. Try again.' }); return; }
    setActive(null);
    setMsg({ ok: true, text: 'Removed. Google Analytics no longer loads.' });
  }
  return (
    <section className="mt-6 rounded-[3px] border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-bold text-slate-900">Google Analytics</h2>
      <p className="mt-1 text-sm text-slate-600">Paste the code Google gives you, or just the ID. It is added to every page. It loads only for visitors who have said yes to analytics.</p>
      <p className="mt-3 text-sm text-slate-800">{active ? <>Current ID: <b>{active}</b></> : 'Nothing saved yet.'}</p>
      <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={6} placeholder={'Paste the Google tag snippet or the ID, for example G-ABC123XYZ4'} className="mt-3 w-full rounded-[3px] border border-slate-300 px-3 py-2.5 font-mono text-xs text-slate-900 outline-none focus:border-[#124E50] focus:ring-2 focus:ring-[#124E50]/20" />
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-2 text-sm ${msg.ok ? 'text-emerald-800' : 'text-red-700'}`}>{msg.text}</p>}
      <div className="mt-3 flex gap-2">
        <button onClick={save} disabled={busy || !code.trim()} className="rounded-[3px] bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">Save</button>
        {active && <button onClick={remove} disabled={busy} className="rounded-[3px] border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60">Remove</button>}
      </div>
    </section>
  );
}
