'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function WaitlistForm({ kind = 'housebuilder' }: { kind?: 'housebuilder' }) {
  const [f, setF] = useState({ company: '', contact_name: '', email: '', phone: '', message: '', website: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.website) return setState('done'); // hidden field: only bots fill it in
    setState('sending');
    const { error } = await createSupabaseBrowserClient().from('pro_waitlist').insert({
      kind, company: f.company.trim(), contact_name: f.contact_name.trim(), email: f.email.trim(), phone: f.phone.trim() || null, message: f.message.trim() || null,
    });
    setState(error ? 'error' : 'done');
  };
  if (state === 'done') return <p className="rounded-xl bg-emerald-50 p-5 text-emerald-900">Thank you. You are on the list and we will email you when this opens.</p>;
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium text-slate-700">Company<input required maxLength={200} className={`${input} mt-1`} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></label>
      <label className="text-sm font-medium text-slate-700">Your name<input required maxLength={200} className={`${input} mt-1`} value={f.contact_name} onChange={(e) => setF({ ...f, contact_name: e.target.value })} /></label>
      <label className="text-sm font-medium text-slate-700">Work email<input required type="email" maxLength={254} className={`${input} mt-1`} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label className="text-sm font-medium text-slate-700">Phone (optional)<input maxLength={40} className={`${input} mt-1`} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">What would you want to list? (optional)<textarea rows={3} maxLength={1500} className={`${input} mt-1`} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Number of developments, regions, plots" /></label>
      <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
      <p className="text-xs text-slate-500 sm:col-span-2">We use these details only to tell you when housebuilder listings open. See our <a href="/privacy" className="underline">privacy policy</a>.</p>
      {state === 'error' && <p className="text-sm text-red-600 sm:col-span-2">Could not send that. Please try again.</p>}
      <button disabled={state === 'sending'} className="rounded-lg bg-[#124E50] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2 sm:w-fit">{state === 'sending' ? 'Sending…' : 'Join the waiting list'}</button>
    </form>
  );
}
