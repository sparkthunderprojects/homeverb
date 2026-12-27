'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function FeatureBox({ propertyId, featuredUntil, slots, used, eligible, reason }: { propertyId: string; featuredUntil: string | null; slots: number; used: number; eligible: boolean; reason: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const active = !!featuredUntil && new Date(featuredUntil).getTime() > Date.now();
  const until = featuredUntil ? new Date(featuredUntil).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  // places used by other homes (this one is counted in `used` when active)
  const left = Math.max(0, slots - used);

  const act = async (on: boolean) => {
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().rpc('feature_property', { p_id: propertyId, p_on: on });
    setBusy(false);
    if (error) { setErr(error.message.replace(/^.*?:\s*/, '')); return; }
    fetch('/api/revalidate', { method: 'POST' }).catch(() => {});
    router.refresh();
  };

  return (
    <section className="border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}>
      <h2 className="font-semibold text-slate-900">Featured home</h2>
      <p className="mt-1 text-sm text-slate-600">A featured home is shown in its own marked strip above the search results that match it. It never changes where any home sits in the results.</p>
      {slots === 0 ? (
        <p className="mt-3 text-sm text-slate-700">Featured homes are not switched on for your agency yet. Use Help to ask the Homeverb team.</p>
      ) : (
        <>
          <p className="mt-3 text-sm text-slate-700">{used} of {slots} featured {slots === 1 ? 'place' : 'places'} in use{!active && left > 0 ? `, ${left} left` : ''}.</p>
          {active ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-teal-800">Featured until {until}</span>
              <button disabled={busy} onClick={() => act(true)} className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50" style={{ borderRadius: 3 }}>Renew for 30 days</button>
              <button disabled={busy} onClick={() => act(false)} className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50" style={{ borderRadius: 3 }}>Stop featuring</button>
            </div>
          ) : eligible ? (
            <button disabled={busy || left === 0} onClick={() => act(true)} className="mt-3 bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50" style={{ borderRadius: 3 }}>{left === 0 ? 'No featured places left' : 'Feature this home for 30 days'}</button>
          ) : (
            <p className="mt-3 text-sm text-slate-600">{reason}</p>
          )}
        </>
      )}
      {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
    </section>
  );
}
