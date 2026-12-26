'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { CONVEYANCER_SERVICES } from '@/lib/conveyancers';

export function ConveyancerJoinForm() {
  const [f, setF] = useState({ name: '', regulator: 'SRA', number: '', address: '', town: '', postcode: '', phone: '', website: '', emailPublic: '', description: '', areas: '', aName: '', aEmail: '', note: '', hp: '' });
  const [services, setServices] = useState<string[]>([]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const input = 'w-full border border-slate-300 bg-white px-3 py-2 text-sm';
  const label = 'block text-xs font-medium text-slate-600';
  const st = { borderRadius: 3 } as const;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (f.hp) return;
    setErr(''); setBusy(true);
    const { error } = await createSupabaseBrowserClient().rpc('conveyancer_apply', {
      p_name: f.name, p_regulator: f.regulator, p_number: f.number, p_address: f.address, p_town: f.town, p_postcode: f.postcode, p_phone: f.phone, p_website: f.website,
      p_email_public: f.emailPublic, p_description: f.description, p_services: services, p_areas: f.areas.split(',').map((x) => x.trim()).filter(Boolean),
      p_applicant_name: f.aName, p_applicant_email: f.aEmail, p_note: f.note,
    });
    if (error) setErr(error.message); else setDone(true);
    setBusy(false);
  }

  if (done) return <div className="border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900" style={st}><p className="font-semibold">Thanks, your firm has been sent for review.</p><p className="mt-1">We will check your regulator number before the firm appears. We may email you at the address you gave.</p></div>;

  return (
    <form onSubmit={submit} className="grid gap-3 border border-slate-200 bg-white p-5 sm:grid-cols-2" style={st}>
      {err && <p className="bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2" style={st}>{err}</p>}
      <label className={`${label} sm:col-span-2`}>Firm name<input required className={input} style={st} value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={160} /></label>
      <label className={label}>Regulator
        <select className={input} style={st} value={f.regulator} onChange={(e) => set('regulator', e.target.value)}>
          <option value="SRA">Solicitors Regulation Authority</option><option value="CLC">Council for Licensed Conveyancers</option><option value="other">Other</option>
        </select>
      </label>
      <label className={label}>Regulator number<input required className={input} style={st} value={f.number} onChange={(e) => set('number', e.target.value)} maxLength={40} /></label>
      <label className={`${label} sm:col-span-2`}>Office address<input className={input} style={st} value={f.address} onChange={(e) => set('address', e.target.value)} maxLength={200} /></label>
      <label className={label}>Town<input className={input} style={st} value={f.town} onChange={(e) => set('town', e.target.value)} maxLength={80} /></label>
      <label className={label}>Postcode<input className={input} style={st} value={f.postcode} onChange={(e) => set('postcode', e.target.value)} maxLength={10} /></label>
      <label className={label}>Phone shown on the page<input type="tel" className={input} style={st} value={f.phone} onChange={(e) => set('phone', e.target.value)} maxLength={40} /></label>
      <label className={label}>Email shown on the page (optional)<input type="email" className={input} style={st} value={f.emailPublic} onChange={(e) => set('emailPublic', e.target.value)} maxLength={200} /></label>
      <label className={`${label} sm:col-span-2`}>Website (optional, starting https://)<input className={input} style={st} value={f.website} onChange={(e) => set('website', e.target.value)} maxLength={200} /></label>
      <fieldset className="sm:col-span-2"><legend className={label}>Services</legend>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
          {Object.entries(CONVEYANCER_SERVICES).map(([k, v]) => (
            <label key={k} className="flex items-center gap-1.5"><input type="checkbox" checked={services.includes(k)} onChange={(e) => setServices((s) => (e.target.checked ? [...s, k] : s.filter((x) => x !== k)))} />{v}</label>
          ))}
        </div>
      </fieldset>
      <label className={`${label} sm:col-span-2`}>Areas you cover, separated by commas (optional)<input className={input} style={st} value={f.areas} onChange={(e) => set('areas', e.target.value)} placeholder="e.g. Newbury, Reading, West Berkshire" /></label>
      <label className={`${label} sm:col-span-2`}>About the firm (optional)<textarea rows={3} maxLength={1200} className={input} style={st} value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
      <label className={label}>Your name<input required className={input} style={st} value={f.aName} onChange={(e) => set('aName', e.target.value)} maxLength={120} /></label>
      <label className={label}>Your email (not shown on the page)<input required type="email" className={input} style={st} value={f.aEmail} onChange={(e) => set('aEmail', e.target.value)} /></label>
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={f.hp} onChange={(e) => set('hp', e.target.value)} />
      <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2">
        <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>I am authorised to list this firm. I understand Homeverb shows these details publicly, does not recommend or rank firms, and may remove a listing.</span>
      </label>
      <button disabled={busy || !agree} className="bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2 sm:w-fit" style={st}>{busy ? 'Sending…' : 'Send for review'}</button>
    </form>
  );
}
