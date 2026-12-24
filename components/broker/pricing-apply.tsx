'use client';

import { useEffect, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';

type Tier = 'solo' | 'growth' | 'exclusive';
const TIERS: { key: Tier; name: string; price: number; popular?: boolean; points: string[] }[] = [
  { key: 'solo', name: 'Solo Broker', price: 79, points: ['Up to 2 postcode districts', 'Maximum of 1 other partner in your patch', 'Full enquiry data', 'Verified badge on your profile', 'Monthly rolling, cancel any time'] },
  { key: 'growth', name: 'Growth Firm', price: 149, popular: true, points: ['Up to 5 postcode districts', 'Priority first refusal on complex cases', 'Routing across several advisers', 'Full enquiry data and Verified badge', 'Monthly rolling, cancel any time'] },
  { key: 'exclusive', name: 'Exclusive Area Partner', price: 299, points: ['Exclusive to you in up to 6 postcode districts', 'Featured local banner on listings in your patch', 'Priority first refusal on complex cases', 'Full enquiry data and Verified badge', 'Monthly rolling, cancel any time'] },
];

const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';

export function PricingAndApply() {
  const [tier, setTier] = useState<Tier | null>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [err, setErr] = useState('');
  const [f, setF] = useState({ name: '', firmName: '', fcaNumber: '', email: '', phone: '', targetPostcodes: '', website: '' });

  useEffect(() => {
    if (!tier) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setTier(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tier]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending'); setErr('');
    try {
      const res = await fetch('/api/broker-applications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, tier }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.success) { setErr(j.error || 'Sorry, that did not send. Please try again.'); setState('error'); return; }
      setState('done');
    } catch { setErr('Could not reach Homeverb. Please check your connection and try again.'); setState('error'); }
  }
  const close = () => { setTier(null); if (state === 'done') { setState('idle'); setF({ name: '', firmName: '', fcaNumber: '', email: '', phone: '', targetPostcodes: '', website: '' }); } };
  const chosen = TIERS.find((t) => t.key === tier);

  return (
    <>
      <div className="grid gap-5 md:grid-cols-3">
        {TIERS.map((t) => (
          <div key={t.key} className={`relative flex flex-col rounded-2xl border bg-white p-6 ${t.popular ? 'border-teal-600 shadow-lg ring-1 ring-teal-600' : 'border-slate-200'}`}>
            {t.popular && <span className="absolute -top-3 left-6 rounded-full bg-teal-700 px-3 py-1 text-xs font-semibold text-white">Most popular</span>}
            <h3 className="text-lg font-semibold text-slate-900">{t.name}</h3>
            <p className="mt-2 text-4xl font-bold text-slate-900">£{t.price}<span className="text-base font-medium text-slate-500">/mo</span></p>
            <p className="mt-1 inline-block self-start rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">Founding Partner: 50% off the first 3 months</p>
            <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-700">
              {t.points.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden />{p}</li>)}
            </ul>
            <button type="button" onClick={() => { setTier(t.key); setState('idle'); }} className={`mt-6 rounded-lg px-4 py-3 text-sm font-semibold ${t.popular ? 'bg-teal-700 text-white hover:bg-teal-800' : 'border border-slate-300 text-slate-800 hover:border-teal-600 hover:text-teal-800'}`}>Apply for {t.name}</button>
          </div>
        ))}
      </div>

      {chosen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Apply for ${chosen.name}`} onClick={close}>
          <div className="max-h-[92vh] w-full max-w-lg overflow-auto rounded-t-2xl bg-white p-6 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Apply: {chosen.name}, £{chosen.price}/mo</h3>
                <p className="mt-1 text-sm text-slate-600">Applying costs nothing and no payment is taken. We check your firm on the FCA Register, then confirm your plan and terms with you before anything is billed.</p>
              </div>
              <button type="button" onClick={close} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            {state === 'done' ? (
              <div className="mt-5 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200" role="status">
                Thanks. We have your application and will be in touch at {f.email} after we have checked the FCA Register.
                <button type="button" onClick={close} className="mt-3 block font-semibold underline">Close</button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-5 space-y-3">
                <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
                <input required className={input} placeholder="Your name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                <input required className={input} placeholder="Firm name" autoComplete="organization" value={f.firmName} onChange={(e) => setF({ ...f, firmName: e.target.value })} />
                <input required inputMode="numeric" className={input} placeholder="FCA firm reference number (6 or 7 digits)" value={f.fcaNumber} onChange={(e) => setF({ ...f, fcaNumber: e.target.value })} />
                <input required type="email" className={input} placeholder="Work email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
                <input type="tel" className={input} placeholder="Phone (optional)" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
                <input required className={input} placeholder="Postcode districts you cover, e.g. BL8, M25" value={f.targetPostcodes} onChange={(e) => setF({ ...f, targetPostcodes: e.target.value })} />
                {state === 'error' && <p className="text-sm font-medium text-red-700" role="alert">{err}</p>}
                <button disabled={state === 'sending'} className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
                  {state === 'sending' && <Loader2 className="h-4 w-4 animate-spin" />}{state === 'sending' ? 'Sending' : 'Send application'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
