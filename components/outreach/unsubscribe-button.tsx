'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function UnsubscribeButton({ token }: { token: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'bad'>('idle');
  const go = async () => {
    setState('busy');
    const { data, error } = await createSupabaseBrowserClient().rpc('outreach_unsubscribe', { p_token: token });
    setState(!error && data ? 'done' : 'bad');
  };
  if (state === 'done') return <p role="status" className="mt-6 font-semibold text-emerald-700">Done. We will not email you about Homeverb again.</p>;
  return (
    <div className="mt-6">
      <button type="button" onClick={go} disabled={state === 'busy'} className="bg-[#124E50] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">Stop emails</button>
      {state === 'bad' && <p role="alert" className="mt-3 text-sm text-red-600">That link is not valid. If you keep getting emails, reply to one and ask us to stop.</p>}
    </div>
  );
}
