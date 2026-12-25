'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { haversineMiles } from '@/lib/property-utils';
import { FormNotice } from '@/components/ui/form-notice';

const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';
const REASONS = ['Selling in the next 1 to 3 months', 'Selling later', 'Letting it out', 'Remortgaging', 'Just curious'];
const MAX = 5;

type Branch = { id: string; name: string; street: string | null; city: string | null; postcode: string | null; claimed: boolean; miles: number };

/** Owner picks up to five local branches. Nothing is ticked for them and branches are listed nearest first, not ranked. */
export function ValuationWizard({ initialPostcode = '', rentCheck }: { initialPostcode?: string; rentCheck?: { price: number; rent: number } }) {
  const gbpf = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;
  const rentMsg = rentCheck ? `I am looking at a property at about ${gbpf(rentCheck.price)} and assuming rent of ${gbpf(rentCheck.rent)} a month. What rent would you expect it to let for, and what do you charge to let and manage it?` : '';
  const [pc, setPc] = useState(initialPostcode);
  const [branches, setBranches] = useState<Branch[] | null>(null);
  const [looking, setLooking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [result, setResult] = useState<{ sent: number; waiting: number } | null>(null);
  const [err, setErr] = useState('');

  const find = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErr('');
    const clean = pc.replace(/\s+/g, '').toUpperCase();
    if (clean.length < 5) return setErr('Please enter your full postcode, for example BL4 7NS.');
    setLooking(true);
    try {
      const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(clean)}`);
      const j: any = await r.json();
      const la = j?.result?.latitude, ln = j?.result?.longitude;
      if (la == null) { setLooking(false); return setErr('We could not find that postcode.'); }
      const d = 10 / 69;
      const dl = d / Math.max(0.2, Math.cos((la * Math.PI) / 180));
      const { data } = await createSupabaseBrowserClient()
        .from('agency_directory_public')
        .select('id,name,street,city,postcode,latitude,longitude,claimed,category')
        .eq('category', 'Real estate agent')
        .gte('latitude', la - d).lte('latitude', la + d).gte('longitude', ln - dl).lte('longitude', ln + dl)
        .limit(400);
      const list: Branch[] = ((data as any[]) || [])
        .filter((a) => a.latitude != null && a.longitude != null)
        .map((a) => ({ id: a.id, name: a.name, street: a.street, city: a.city, postcode: a.postcode, claimed: !!a.claimed, miles: haversineMiles(la, ln, Number(a.latitude), Number(a.longitude)) }))
        .filter((a) => a.miles <= 10)
        .sort((a, b) => a.miles - b.miles)
        .slice(0, 15);
      setBranches(list);
      setPicked([]);
    } catch {
      setErr('Sorry, that search did not work. Please try again.');
    }
    setLooking(false);
  };

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX ? p : [...p, id]));

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr('');
    const f = new FormData(e.currentTarget);
    if (f.get('website')) return setState('done');
    if (!picked.length) return setErr('Tick at least one agent.');
    setState('busy');
    const beds = Number(f.get('bedrooms'));
    const { data, error } = await createSupabaseBrowserClient().rpc('submit_valuation_multi', {
      p_directories: picked,
      p_name: String(f.get('name') || ''), p_email: String(f.get('email') || ''), p_phone: String(f.get('phone') || ''),
      p_address: String(f.get('address') || ''), p_postcode: pc.trim(), p_type: String(f.get('type') || ''),
      p_bedrooms: beds > 0 ? beds : null, p_reason: String(f.get('reason') || ''), p_message: String(f.get('message') || ''),
    });
    if (error) {
      setState('idle');
      return setErr(/too many/.test(error.message) ? 'You have already sent a few requests today. The agents you chose will be in touch.' : 'Sorry, that did not send. Please check your details and try again.');
    }
    setResult(data as { sent: number; waiting: number });
    setState('done');
  };

  if (state === 'done') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-800">
        <h2 className="text-lg font-bold text-slate-900">Thank you</h2>
        {result && result.sent > 0 && <p className="mt-2">Your request has gone to {result.sent} {result.sent === 1 ? 'agent' : 'agents'} on Homeverb. They will contact you directly.</p>}
        {result && result.waiting > 0 && (
          <p className="mt-2">{result.waiting} of the {result.waiting === 1 ? 'agents you chose has' : 'agents you chose have'} not joined Homeverb yet. We keep your request for 60 days and pass it on only if that branch joins in that time. We do not contact them ourselves. If you would rather they had it sooner, ring them.</p>
        )}
        <p className="mt-3 text-slate-600">There is no cost and no obligation. You can ask any agent to delete your details.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={find} className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-bold text-slate-900">1. Where is the property?</h2>
        <div className="mt-3 flex gap-2">
          <input value={pc} onChange={(e) => setPc(e.target.value)} placeholder="Postcode" aria-label="Postcode" maxLength={12} className={`${input} max-w-[200px]`} />
          <button disabled={looking} className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{looking ? 'Looking…' : 'Show nearby agents'}</button>
        </div>
        {err && !branches && <p className="mt-2 text-sm text-red-600">{err}</p>}
      </form>

      {branches && (
        <form onSubmit={submit} className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">2. Choose up to {MAX} agents</h2>
            <p className="mt-1 text-xs text-slate-500">Nearest first. This is not a ranking, and none are ticked for you. {picked.length} of {MAX} chosen.</p>
            {branches.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">We have no estate agents listed within 10 miles of that postcode. <Link href="/estate-agents" className="font-semibold text-teal-700 hover:underline">Search all agents</Link></p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {branches.map((b) => {
                  const on = picked.includes(b.id);
                  const full = !on && picked.length >= MAX;
                  return (
                    <li key={b.id}>
                      <label className={`flex items-start gap-3 py-2.5 text-sm ${full ? 'opacity-50' : 'cursor-pointer'}`}>
                        <input type="checkbox" className="mt-1" checked={on} disabled={full} onChange={() => toggle(b.id)} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-slate-900">{b.name}</span>
                          <span className="block text-xs text-slate-500">{[b.street, b.city, b.postcode].filter(Boolean).join(', ')}</span>
                        </span>
                        <span className="shrink-0 text-xs text-slate-600">{b.miles < 0.1 ? '<0.1' : b.miles.toFixed(1)} mi</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">3. About you and the property</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input name="name" required minLength={2} maxLength={120} placeholder="Your name" aria-label="Your name" className={input} />
              <input name="email" type="email" required maxLength={200} placeholder="Email" aria-label="Email" className={input} />
              <input name="phone" type="tel" maxLength={40} placeholder="Phone (optional)" aria-label="Phone" className={input} />
              <select name="type" aria-label="Type of home" className={input} defaultValue=""><option value="">Type of home</option>{['Detached', 'Semi-detached', 'Terraced', 'Flat', 'Bungalow', 'Other'].map((t) => <option key={t}>{t}</option>)}</select>
              <input name="address" required minLength={5} maxLength={240} placeholder={rentCheck ? 'Property address, or the street if you have not bought yet' : 'House number and street'} aria-label="Property address" className={`${input} sm:col-span-2`} />
              <select name="bedrooms" aria-label="Bedrooms" className={input} defaultValue=""><option value="">Bedrooms</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 5 ? '5 or more' : n}</option>)}</select>
              <select name="reason" aria-label="Why do you want a valuation" className={input} defaultValue={rentCheck ? 'Letting it out' : ''}><option value="">Why do you want a valuation? (optional)</option>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
              <textarea name="message" rows={rentCheck ? 4 : 2} maxLength={1000} defaultValue={rentMsg} placeholder="Anything else? (optional)" aria-label="Message" className={`${input} sm:col-span-2`} />
              <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            </div>
            {err && branches && <p className="mt-3 text-sm text-red-600">{err}</p>}
            <p className="mt-3 text-[11px] leading-snug text-slate-500">Your details go only to the agents you tick. If a branch has not joined Homeverb yet, we hold your request for 60 days and pass it on only if it joins. We do not email or ring agents ourselves, and we do not use your details for marketing.</p>
            <FormNotice kind="enquiry" className="mt-1" />
            <button disabled={state === 'busy' || !picked.length} className="mt-3 rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{state === 'busy' ? 'Sending…' : rentCheck ? `Ask ${picked.length || ''} ${picked.length === 1 ? 'agent' : 'agents'}` : `Send to ${picked.length || ''} ${picked.length === 1 ? 'agent' : 'agents'}`}</button>
          </div>
        </form>
      )}
    </div>
  );
}
