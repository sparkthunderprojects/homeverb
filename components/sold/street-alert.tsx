'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { FormNotice } from '@/components/ui/form-notice';

/** One-click alert for a street: emails when a home on it is listed or reduced. Uses the same saved-search system as the search page. */
export function StreetAlert({ street, outcode }: { street: string; outcode: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const label = `Homes on ${street}, ${outcode}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('saving');
    const params = new URLSearchParams({ street, outcode });
    const { error } = await createSupabaseBrowserClient().from('saved_searches').insert({ email: email.trim(), frequency: 'instant', label, params: params.toString() });
    setState(error ? 'error' : 'done');
  };

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="street-alert-h">
      <h2 id="street-alert-h" className="text-base font-bold text-slate-900">Want to live on {street}?</h2>
      <p className="mt-1 text-sm text-slate-600">We will email you when a home on this street is listed for sale or to rent on Homeverb, or when its price is reduced.</p>
      {state === 'done' ? (
        <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Done. We will email {email} when a home on {street} comes up. Every email has a link to stop.</p>
      ) : !open ? (
        <button type="button" onClick={() => setOpen(true)} className="mt-3 rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white">Tell me when one is listed</button>
      ) : (
        <form onSubmit={submit} className="mt-3 flex flex-wrap items-start gap-2">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-label="Email" maxLength={200} className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" />
          <button disabled={state === 'saving'} className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{state === 'saving' ? 'Saving…' : 'Create alert'}</button>
          {state === 'error' && <p className="w-full text-sm text-red-600">Could not save that. Check the email and try again.</p>}
          <FormNotice kind="alert" />
        </form>
      )}
    </section>
  );
}
