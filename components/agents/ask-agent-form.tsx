'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { FormNotice } from '@/components/ui/form-notice';

const input = 'w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';

export function AskAgentForm({ agencyId, profileId, firstName, replyHours }: { agencyId: string; profileId: string; firstName: string; replyHours: number | null }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get('website')) return setState('done');
    setState('busy');
    const { error } = await createSupabaseBrowserClient().from('enquiries').insert({
      agency_id: agencyId, profile_id: profileId, property_id: null, kind: 'enquiry', status: 'new',
      name: String(f.get('name') || '').trim(), email: String(f.get('email') || '').trim(), phone: String(f.get('phone') || '').trim() || null,
      message: String(f.get('message') || '').trim().slice(0, 2000),
    });
    setState(error ? 'error' : 'done');
  };
  return (
    <section className="border-t-2 border-slate-900 pt-3" aria-labelledby="ask-h">
      <h2 id="ask-h" className="text-lg font-bold text-slate-900">Ask {firstName}</h2>
      <p className="mt-1 text-sm text-slate-600">{replyHours != null ? `The agency typically replies within ${replyHours} hours.` : 'Your message goes straight to them.'}</p>
      {state === 'done' ? <p className="mt-3 bg-emerald-50 p-3 text-sm text-emerald-900">Sent. {firstName} will be in touch.</p> : (
        <form onSubmit={submit} className="mt-3 space-y-2">
          <input name="name" required minLength={1} placeholder="Your name" aria-label="Your name" className={input} />
          <input name="email" type="email" required placeholder="Email" aria-label="Email" className={input} />
          <input name="phone" placeholder="Phone (optional)" aria-label="Phone" className={input} />
          <textarea name="message" required minLength={10} rows={3} placeholder={`What would you like to ask ${firstName}?`} aria-label="Message" className={input} />
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          {state === 'error' && <p className="text-sm text-red-600">That did not send. Please check your details and try again.</p>}
          <FormNotice kind="enquiry" />
          <button disabled={state === 'busy'} className="w-full bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{state === 'busy' ? 'Sending…' : `Send to ${firstName}`}</button>
        </form>
      )}
    </section>
  );
}
