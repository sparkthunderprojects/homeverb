'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function FeaturedSlots({ agentId, initial }: { agentId: string; initial: number }) {
  const [v, setV] = useState(String(initial));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); setMsg('');
    const n = Math.max(0, Math.min(50, Math.floor(Number(v) || 0)));
    const { error } = await createSupabaseBrowserClient().rpc('admin_set_featured_slots', { p_agent: agentId, p_slots: n });
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setV(String(n)); setMsg('Saved');
    fetch('/api/revalidate', { method: 'POST' }).catch(() => {});
  };
  return (
    <div className="border-t border-slate-100 px-5 py-3">
      <label className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
        <span className="font-medium">Featured places</span>
        <input type="number" min={0} max={50} value={v} onChange={(e) => setV(e.target.value)} className="w-20 border border-slate-300 px-2 py-1 text-sm" style={{ borderRadius: 3 }} />
        <button onClick={save} disabled={busy} className="border border-slate-300 bg-white px-3 py-1 text-sm font-medium hover:bg-slate-50 disabled:opacity-50" style={{ borderRadius: 3 }}>Save</button>
        {msg && <span className="text-xs text-slate-500">{msg}</span>}
      </label>
      <p className="mt-1 text-xs text-slate-500">How many homes this agency can feature at once. 0 means switched off.</p>
    </div>
  );
}
