'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';

/** Owners reading local sold prices are the best source of valuation leads. The request goes to up to three agents who cover the area. */
export function SellCta({ postcode = '', area }: { postcode?: string; area: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [sent, setSent] = useState(0);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr('');
    const f = new FormData(e.currentTarget);
    if (f.get('website')) return setState('done');
    setState('busy');
    const beds = Number(f.get('bedrooms'));
    const { data, error } = await createSupabaseBrowserClient().rpc('submit_area_valuation_request', {
      p_name: String(f.get('name') || ''), p_email: String(f.get('email') || ''), p_phone: String(f.get('phone') || ''),
      p_address: String(f.get('address') || ''), p_postcode: String(f.get('postcode') || ''), p_type: String(f.get('type') || ''),
      p_bedrooms: beds > 0 ? beds : null, p_message: '',
    });
    if (error) {
      setState('idle');
      return setErr(/too many/.test(error.message) ? 'You have already sent a few requests today. Agents will be in touch.' : /postcode/.test(error.message) ? 'Please enter the full postcode, for example BL4 7NS.' : 'Sorry, that did not send. Please check your details and try again.');
    }
    setSent(Number(data) || 0);
    setState('done');
  };

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6" aria-labelledby="sell-h">
      <h2 id="sell-h" className="text-lg font-bold text-slate-900">Thinking of selling or letting in {area}?</h2>
      <p className="mt-1 text-sm text-slate-600">Ask local estate agents on Homeverb for a free valuation of your home. No obligation.</p>
      {state === 'done' ? (
        <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          {sent > 0 ? `Thank you. Your request has gone to ${sent} local agent${sent === 1 ? '' : 's'}, who will contact you directly.` : 'Thank you. No estate agents cover this postcode on Homeverb yet, so your request has not been passed on. Try again soon as more agents join.'}
        </p>
      ) : !open ? (
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button type="button" onClick={() => setOpen(true)} className="rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white">Request a free valuation</button>
          <a href={`/valuation${postcode.trim().length >= 5 ? `?pc=${encodeURIComponent(postcode.trim())}` : ''}`} className="text-sm font-semibold text-teal-700 hover:underline">Or choose your own agents</a>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <input name="name" required minLength={2} maxLength={120} placeholder="Your name" className={input} />
          <input name="email" type="email" required maxLength={200} placeholder="Email" className={input} />
          <input name="phone" type="tel" maxLength={40} placeholder="Phone (optional)" className={input} />
          <input name="postcode" required defaultValue={postcode} maxLength={12} placeholder="Postcode" className={input} />
          <input name="address" required minLength={5} maxLength={240} placeholder="House number and street" className={`${input} sm:col-span-2`} />
          <select name="type" className={input} defaultValue=""><option value="">Type of home</option>{['Detached', 'Semi-detached', 'Terraced', 'Flat', 'Bungalow', 'Other'].map((t) => <option key={t}>{t}</option>)}</select>
          <select name="bedrooms" className={input} defaultValue=""><option value="">Bedrooms</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 5 ? '5 or more' : n}</option>)}</select>
          {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
          <button disabled={state === 'busy'} className="rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2">{state === 'busy' ? 'Sending…' : 'Send to local agents'}</button>
          <p className="text-[11px] leading-snug text-slate-500 sm:col-span-2">Your details go to up to three estate agents who cover this postcode, so they can contact you about a valuation. They are not shared with anyone else or used for marketing.</p>
        </form>
      )}
    </section>
  );
}
