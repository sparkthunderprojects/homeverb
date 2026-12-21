'use client';

import { bumpPublicData } from '@/lib/revalidate';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function BrokerSetupForm({ email }: { email: string }) {
  const router = useRouter();
  const [f, setF] = useState({ name: '', frn: '', firm_type: 'directly_authorised', principal: '', phone: '', email, city: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const label = 'block text-xs font-medium text-slate-600';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!/^\d{6,7}$/.test(f.frn.trim())) return setErr('Enter your 6 or 7 digit FCA firm reference number (FRN).');
    if (f.firm_type === 'appointed_representative' && !f.principal.trim()) return setErr('Enter your principal firm.');
    setBusy(true);
    const { error } = await createSupabaseBrowserClient().rpc('broker_register', {
      p_name: f.name, p_frn: f.frn.trim(), p_firm_type: f.firm_type, p_principal: f.principal, p_phone: f.phone, p_email: f.email, p_city: f.city,
    });
    if (error) { setErr(error.message); setBusy(false); return; }
    router.push('/broker/dashboard');
    bumpPublicData(); router.refresh();
  };

  return (
    <form onSubmit={submit} className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{err}</p>}
      <label className={`${label} sm:col-span-2`}>Firm name<input required className={input} value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={150} /></label>
      <label className={label}>FCA firm reference number (FRN)<input required inputMode="numeric" className={input} value={f.frn} onChange={(e) => set('frn', e.target.value)} placeholder="e.g. 123456" /></label>
      <label className={label}>Authorisation
        <select className={input} value={f.firm_type} onChange={(e) => set('firm_type', e.target.value)}>
          <option value="directly_authorised">Directly authorised by the FCA</option>
          <option value="appointed_representative">Appointed representative</option>
        </select>
      </label>
      {f.firm_type === 'appointed_representative' && <label className={`${label} sm:col-span-2`}>Principal firm<input className={input} value={f.principal} onChange={(e) => set('principal', e.target.value)} /></label>}
      <label className={label}>Phone<input type="tel" className={input} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></label>
      <label className={label}>Public email<input type="email" className={input} value={f.email} onChange={(e) => set('email', e.target.value)} /></label>
      <label className={`${label} sm:col-span-2`}>Town or city<input className={input} value={f.city} onChange={(e) => set('city', e.target.value)} /></label>
      <button disabled={busy} className="rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2">{busy ? 'Saving…' : 'Submit for approval'}</button>
      <p className="text-xs text-slate-500 sm:col-span-2">Only FCA-authorised firms, or their appointed representatives, can be listed. Homeverb is not a mortgage broker and does not give mortgage advice.</p>
    </form>
  );
}
