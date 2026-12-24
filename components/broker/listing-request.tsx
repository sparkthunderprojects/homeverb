'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function ListingRequest({ brokerId, requested }: { brokerId: string; requested: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (requested) return <p className="mt-2 text-sm font-semibold text-emerald-800">We have your request and will email you when plans open.</p>;
  const go = async () => {
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().rpc('broker_request_listing', { p_id: brokerId });
    if (error) setErr('Could not send that. Try again.'); else router.refresh();
    setBusy(false);
  };
  return (
    <div className="mt-2">
      <button type="button" disabled={busy} onClick={go} className="rounded-md bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Tell me when plans open</button>
      {err && <p role="alert" className="mt-1 text-xs font-semibold text-red-700">{err}</p>}
    </div>
  );
}
