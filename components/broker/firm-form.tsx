'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function FirmForm({ firm }: { firm: any }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const s = (v: unknown) => (v == null ? '' : String(v));
  const [f, setF] = useState({
    name: s(firm.name), frn: s(firm.frn), firm_type: s(firm.firm_type), principal_firm: s(firm.principal_firm), whole_of_market: !!firm.whole_of_market,
    description: s(firm.description), phone: s(firm.phone), email: s(firm.email), website: s(firm.website), city: s(firm.city), postcode: s(firm.postcode),
    areas: (firm.areas || []).join(', '), languages: (firm.languages || []).join(', '), fee_info: s(firm.fee_info),
  });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const list = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 30);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    if (!/^\d{6,7}$/.test(f.frn.trim())) return setErr('The FRN must be 6 or 7 digits.');
    setBusy(true);
    try {
      let logo = firm.logo_url || null;
      if (file) {
        if (!file.type.startsWith('image/') || file.size > 3_000_000) throw new Error('Choose a logo image under 3 MB.');
        const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
        const path = `${firm.id}/logo/${Date.now()}.${ext}`;
        const { error: ue } = await sb.storage.from('homeverb-listings').upload(path, file, { contentType: file.type });
        if (ue) throw new Error(`Logo upload failed: ${ue.message}`);
        logo = sb.storage.from('homeverb-listings').getPublicUrl(path).data.publicUrl;
      }
      const web = f.website.trim();
      const { error } = await sb.from('brokers').update({
        name: f.name.trim(), frn: f.frn.trim(), firm_type: f.firm_type, principal_firm: f.principal_firm.trim() || null, whole_of_market: f.whole_of_market,
        description: f.description.trim() || null, phone: f.phone.trim() || null, email: f.email.trim() || null,
        website: web ? (/^https?:\/\//i.test(web) ? web : `https://${web}`) : null, city: f.city.trim() || null, postcode: f.postcode.trim() || null,
        areas: list(f.areas), languages: list(f.languages), fee_info: f.fee_info.trim() || null, logo_url: logo,
      }).eq('id', firm.id);
      if (error) throw new Error(error.message);
      setMsg(f.frn.trim() !== firm.frn ? 'Saved. Because the FRN changed, your firm goes back to pending approval.' : 'Saved.');
      router.refresh();
    } catch (e: any) { setErr(e.message || 'Something went wrong'); }
    setBusy(false);
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const label = 'block text-xs font-medium text-slate-600';
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{err}</p>}
      {msg && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 sm:col-span-2">{msg}</p>}
      <label className={label}>Firm name<input required className={input} value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
      <label className={label}>FCA FRN<input required className={input} value={f.frn} onChange={(e) => set('frn', e.target.value)} /></label>
      <label className={label}>Authorisation
        <select className={input} value={f.firm_type} onChange={(e) => set('firm_type', e.target.value)}>
          <option value="directly_authorised">Directly authorised</option>
          <option value="appointed_representative">Appointed representative</option>
        </select>
      </label>
      <label className={label}>Principal firm (appointed representatives)<input className={input} value={f.principal_firm} onChange={(e) => set('principal_firm', e.target.value)} /></label>
      <label className={`${label} sm:col-span-2`}>About your firm<textarea rows={5} maxLength={3000} className={input} value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
      <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" checked={f.whole_of_market} onChange={(e) => set('whole_of_market', e.target.checked)} /> We advise on products from across the whole of the market</label>
      <label className={`${label} sm:col-span-2`}>How you charge (be clear: fee, commission, or both)<textarea rows={2} maxLength={500} className={input} value={f.fee_info} onChange={(e) => set('fee_info', e.target.value)} placeholder="e.g. Free initial chat. Fee of £499 payable on mortgage offer, plus procuration fee from the lender." /></label>
      <label className={label}>Phone<input type="tel" className={input} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></label>
      <label className={label}>Public email<input type="email" className={input} value={f.email} onChange={(e) => set('email', e.target.value)} /></label>
      <label className={label}>Website<input className={input} value={f.website} onChange={(e) => set('website', e.target.value)} /></label>
      <label className={label}>Town or city<input className={input} value={f.city} onChange={(e) => set('city', e.target.value)} /></label>
      <label className={label}>Postcode<input className={input} value={f.postcode} onChange={(e) => set('postcode', e.target.value)} /></label>
      <label className={label}>Areas you cover (comma separated)<input className={input} value={f.areas} onChange={(e) => set('areas', e.target.value)} placeholder="e.g. London, Kent, Essex or Nationwide" /></label>
      <label className={`${label} sm:col-span-2`}>Languages spoken (comma separated)<input className={input} value={f.languages} onChange={(e) => set('languages', e.target.value)} /></label>
      <label className={`${label} sm:col-span-2`}>Logo<input type="file" accept="image/*" className="mt-1 block text-sm" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
      <button disabled={busy} className="rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2 sm:w-fit">{busy ? 'Saving…' : 'Save firm profile'}</button>
    </form>
  );
}
