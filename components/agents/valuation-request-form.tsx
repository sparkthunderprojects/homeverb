'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { FormNotice } from '@/components/ui/form-notice';

const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';

export function ValuationRequestForm({ agencyId, agencyName }: { agencyId: string; agencyName: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [err, setErr] = useState('');
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr('');
    const f = new FormData(e.currentTarget);
    if (f.get('website')) return setState('done'); // honeypot
    setState('busy');
    const beds = Number(f.get('bedrooms'));
    const { error } = await createSupabaseBrowserClient().rpc('submit_valuation_request', {
      p_agency: agencyId,
      p_name: String(f.get('name') || ''),
      p_email: String(f.get('email') || ''),
      p_phone: String(f.get('phone') || ''),
      p_address: String(f.get('address') || ''),
      p_postcode: String(f.get('postcode') || ''),
      p_type: String(f.get('type') || ''),
      p_bedrooms: beds > 0 ? beds : null,
      p_message: String(f.get('message') || ''),
    });
    if (error) {
      setState('idle');
      return setErr(/too many/.test(error.message) ? 'You have already asked this agent today. They will be in touch.' : 'Sorry, that did not send. Please check your details and try again.');
    }
    setState('done');
  };
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6" aria-labelledby="val-h">
      <h2 id="val-h" className="text-xl font-bold text-slate-900">Thinking of selling or letting?</h2>
      <p className="mt-1 text-sm text-slate-600">Ask {agencyName} for a free valuation of your home. Your details go only to this agent.</p>
      {state === 'done' ? (
        <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Thank you. {agencyName} will be in touch soon.</p>
      ) : (
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input name="name" required minLength={2} placeholder="Your name" aria-label="Your name" className={input} />
          <input name="email" type="email" required placeholder="Email" aria-label="Email" className={input} />
          <input name="phone" placeholder="Phone (optional)" aria-label="Phone" className={input} />
          <input name="postcode" placeholder="Postcode" aria-label="Postcode" className={input} />
          <input name="address" required minLength={5} placeholder="Property address" aria-label="Property address" className={`${input} sm:col-span-2`} />
          <select name="type" aria-label="Property type" className={input} defaultValue=""><option value="">Property type</option><option>House</option><option>Flat</option><option>Bungalow</option><option>Other</option></select>
          <input name="bedrooms" type="number" min={1} max={20} placeholder="Bedrooms" aria-label="Bedrooms" className={input} />
          <textarea name="message" rows={2} placeholder="Anything else? (optional)" aria-label="Message" className={`${input} sm:col-span-2`} />
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
          <FormNotice kind="enquiry" />
          <button disabled={state === 'busy'} className="rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2">{state === 'busy' ? 'Sending…' : 'Request a free valuation'}</button>
        </form>
      )}
    </section>
  );
}
