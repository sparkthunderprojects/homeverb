'use client';

import { bumpPublicData } from '@/lib/revalidate';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type P = { id: string; name: string; email: string | null; phone: string | null; created_at: string };

export function AgencyApprovals({ pending }: { pending: P[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  if (!pending.length) return null;
  const act = async (id: string, approve: boolean) => {
    setBusy(id);
    setErr('');
    const { error } = await createSupabaseBrowserClient().rpc('review_agency', { p_agent_id: id, p_approve: approve });
    setBusy(null);
    if (error) return setErr(error.message);
    bumpPublicData(); router.refresh();
  };
  return (
    <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-5">
      <h2 className="text-base font-semibold text-amber-900">Waiting for approval ({pending.length})</h2>
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
      <ul className="mt-3 divide-y divide-amber-200">
        {pending.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="text-sm">
              <p className="font-semibold text-slate-900">{p.name}</p>
              <p className="text-slate-600">{p.email} {p.phone ? `· ${p.phone}` : ''}</p>
            </div>
            <div className="flex gap-2">
              <button disabled={busy === p.id} onClick={() => act(p.id, true)} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60">Approve</button>
              <button disabled={busy === p.id} onClick={() => act(p.id, false)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-60">Reject</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
