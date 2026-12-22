'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function UnsubscribeButton({ token }: { token: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'gone' | 'error'>('idle');
  const go = async () => {
    setState('busy');
    const { data, error } = await createSupabaseBrowserClient().rpc('unsubscribe_alert', { p_token: token });
    setState(error ? 'error' : data ? 'done' : 'gone');
  };
  if (state === 'done' || state === 'gone') {
    return <p className="mt-6 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{state === 'done' ? 'Done. We have stopped that alert.' : 'That alert was already stopped.'} <Link href="/" className="font-semibold underline">Back to Homeverb</Link></p>;
  }
  return (
    <>
      <button onClick={go} disabled={state === 'busy'} className="mt-6 rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{state === 'busy' ? 'Stopping…' : 'Stop this alert'}</button>
      {state === 'error' && <p className="mt-3 text-sm text-red-600">That did not work. Please try again.</p>}
    </>
  );
}
