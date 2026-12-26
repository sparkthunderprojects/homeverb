'use client';
import { useState } from 'react';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { CONVEYANCER_SERVICES } from '@/lib/conveyancers';

export type ManagedFirm = { id: string; name: string; slug: string; phone: string | null; website: string | null; email_public: string | null; description: string | null; services: string[]; areas: string[] };

export function ManageFirmForm({ firm }: { firm: ManagedFirm }) {
  const [f, setF] = useState({ phone: firm.phone || '', website: firm.website || '', email: firm.email_public || '', description: firm.description || '', areas: firm.areas.join(', ') });
  const [services, setServices] = useState<string[]>(firm.services);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);
  const input = 'w-full border border-slate-300 bg-white px-3 py-2 text-sm';
  const label = 'block text-xs font-medium text-slate-600';
  const st = { borderRadius: 3 } as const;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setSaved(false); setBusy(true);
    const { error } = await createSupabaseBrowserClient().rpc('conveyancer_update_own', {
      p_id: firm.id, p_phone: f.phone, p_website: f.website, p_email_public: f.email, p_description: f.description, p_services: services,
      p_areas: f.areas.split(',').map((x) => x.trim()).filter(Boolean),
    });
    if (error) setErr(error.message);
    else { setSaved(true); fetch('/api/revalidate', { method: 'POST' }).catch(() => {}); }
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="grid gap-3 border border-slate-200 bg-white p-5 sm:grid-cols-2" style={st}>
      <div className="flex items-baseline justify-between sm:col-span-2">
        <h2 className="font-semibold text-slate-900">{firm.name}</h2>
        <Link href={`/conveyancers/${firm.slug}`} className="text-sm text-teal-700 hover:underline">View page</Link>
      </div>
      {err && <p className="bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2" style={st}>{err}</p>}
      {saved && <p className="bg-emerald-50 px-3 py-2 text-sm text-emerald-800 sm:col-span-2" style={st}>Saved. The public page updates within a few minutes.</p>}
      <label className={label}>Phone shown on the page<input type="tel" className={input} style={st} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={40} /></label>
      <label className={label}>Email shown on the page<input type="email" className={input} style={st} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={200} /></label>
      <label className={`${label} sm:col-span-2`}>Website (starting https://)<input className={input} style={st} value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} maxLength={200} /></label>
      <fieldset className="sm:col-span-2"><legend className={label}>Services</legend>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
          {Object.entries(CONVEYANCER_SERVICES).map(([k, v]) => (
            <label key={k} className="flex items-center gap-1.5"><input type="checkbox" checked={services.includes(k)} onChange={(e) => setServices((s) => (e.target.checked ? [...s, k] : s.filter((x) => x !== k)))} />{v}</label>
          ))}
        </div>
      </fieldset>
      <label className={`${label} sm:col-span-2`}>Areas you cover, separated by commas<input className={input} style={st} value={f.areas} onChange={(e) => setF({ ...f, areas: e.target.value })} placeholder="e.g. Newbury, Reading, West Berkshire" /></label>
      <label className={`${label} sm:col-span-2`}>About the firm<textarea rows={4} maxLength={1200} className={input} style={st} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      <p className="text-xs text-slate-500 sm:col-span-2">Please describe your firm factually. Homeverb does not allow claims such as &quot;best&quot; or &quot;cheapest&quot;, or statements about regulation that the register does not show.</p>
      <button disabled={busy} className="justify-self-start bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" style={st}>{busy ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}
