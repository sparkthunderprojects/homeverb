'use client';

import { useState } from 'react';
import { PURPOSES, RISK_WARNING } from '@/lib/broker-constants';
import { FormNotice } from '@/components/ui/form-notice';

export function BrokerLeadForm({ brokerId, brokerName, adviserId, propertyId, source = 'profile', defaultPrice }: { brokerId: string; brokerName: string; adviserId?: string; propertyId?: string; source?: string; defaultPrice?: number }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', purpose: 'first_time', price: defaultPrice ? String(defaultPrice) : '', deposit: '', time: '', message: '', website: '' });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const label = 'block text-xs font-medium text-slate-600';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    const r = await fetch('/api/broker-lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, brokerId, adviserId, propertyId, source, consent }) });
    const j = (await r.json()) as { error?: string };
    if (!r.ok) setErr(j.error || 'Sorry, that did not send.'); else setDone(true);
    setBusy(false);
  };

  if (done) return <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900"><p className="font-semibold">Thanks, your request has gone to {brokerName}.</p><p className="mt-1">They will contact you using the details you gave. Nothing has been shared with anyone else.</p></div>;

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
      <h2 className="text-lg font-semibold text-slate-900 sm:col-span-2">Speak to {brokerName}</h2>
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{err}</p>}
      <label className={label}>Your name<input required className={input} value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={120} /></label>
      <label className={label}>Email<input required type="email" className={input} value={f.email} onChange={(e) => set('email', e.target.value)} /></label>
      <label className={label}>Phone (optional)<input type="tel" className={input} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></label>
      <label className={label}>I need help with
        <select className={input} value={f.purpose} onChange={(e) => set('purpose', e.target.value)}>
          {Object.entries(PURPOSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className={label}>Property price (optional)<input inputMode="numeric" className={input} value={f.price} onChange={(e) => set('price', e.target.value.replace(/[^\d]/g, ''))} placeholder="£" /></label>
      <label className={label}>Deposit (optional)<input inputMode="numeric" className={input} value={f.deposit} onChange={(e) => set('deposit', e.target.value.replace(/[^\d]/g, ''))} placeholder="£" /></label>
      <label className={`${label} sm:col-span-2`}>Best time to call (optional)<input className={input} value={f.time} onChange={(e) => set('time', e.target.value)} maxLength={100} placeholder="e.g. weekday evenings" /></label>
      <label className={`${label} sm:col-span-2`}>Anything else? (optional)<textarea rows={3} maxLength={1500} className={input} value={f.message} onChange={(e) => set('message', e.target.value)} /></label>
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={f.website} onChange={(e) => set('website', e.target.value)} />
      <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2">
        <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I agree that Homeverb may pass these details to {brokerName} only, so they can contact me about my enquiry. I can ask them to stop at any time.</span>
      </label>
      <FormNotice kind="lead" />
      <button disabled={busy || !consent} className="rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2 sm:w-fit">{busy ? 'Sending…' : 'Send my details'}</button>
      <p className="text-xs text-slate-500 sm:col-span-2">{RISK_WARNING}</p>
    </form>
  );
}
