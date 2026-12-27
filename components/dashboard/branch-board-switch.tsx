'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function BranchBoardSwitch({ on }: { on: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  const flip = async () => {
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().rpc('set_branch_board', { p_on: !on });
    setBusy(false);
    if (error) return setErr('Could not save that.');
    router.refresh();
  };
  return <div><button onClick={flip} disabled={busy} className={on ? 'border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700' : 'bg-[#124E50] px-3 py-1.5 text-sm font-semibold text-white'} style={{ borderRadius: 3 }}>{on ? 'Switch off' : 'Switch on'}</button>{err && <p className="mt-1 text-sm text-red-700">{err}</p>}</div>;
}
