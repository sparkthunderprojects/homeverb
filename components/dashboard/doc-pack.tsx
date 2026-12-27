'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type Doc = { id: string; name: string; path: string; size_bytes: number | null; shared: boolean; created_at: string };
const OK = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export function DocPack({ agencyId, propertyId, docs, token, enabled, siteUrl }: { agencyId: string; propertyId: string; docs: Doc[]; token: string | null; enabled: boolean; siteUrl: string }) {
  const sb = createSupabaseBrowserClient();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [tok, setTok] = useState(token);
  const [on, setOn] = useState(enabled);
  const link = tok ? `${siteUrl}/docs/${tok}` : '';

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setMsg('');
    for (const f of Array.from(files)) {
      if (!OK.includes(f.type)) { setMsg(`${f.name}: only PDF, JPG, PNG or WebP files.`); continue; }
      if (f.size > 10 * 1024 * 1024) { setMsg(`${f.name}: files must be under 10 MB.`); continue; }
      const path = `${agencyId}/${propertyId}/${crypto.randomUUID()}.${f.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'}`;
      const up = await sb.storage.from('homeverb-docs').upload(path, f, { contentType: f.type });
      if (up.error) { setMsg(`${f.name}: could not upload.`); continue; }
      const { error } = await sb.from('property_documents').insert({ agency_id: agencyId, property_id: propertyId, name: f.name.replace(/\.[^.]+$/, '').slice(0, 160), path, size_bytes: f.size, content_type: f.type });
      if (error) { await sb.storage.from('homeverb-docs').remove([path]); setMsg(`${f.name}: could not save.`); }
    }
    setBusy(false); router.refresh();
  };
  const toggleShared = async (d: Doc) => { await sb.from('property_documents').update({ shared: !d.shared }).eq('id', d.id); router.refresh(); };
  const remove = async (d: Doc) => {
    if (!window.confirm(`Delete "${d.name}"? This cannot be undone.`)) return;
    await sb.storage.from('homeverb-docs').remove([d.path]); await sb.from('property_documents').delete().eq('id', d.id); router.refresh();
  };
  const setLink = async (v: boolean) => {
    const { data, error } = await sb.rpc('set_doc_link', { p_property: propertyId, p_enabled: v });
    if (error) return setMsg('Could not change the link.');
    setTok(String(data)); setOn(v);
  };
  return (
    <div className="space-y-5">
      <section className="border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}>
        <h2 className="font-semibold text-slate-900">Documents</h2>
        {docs.length === 0 ? <p className="mt-2 text-sm text-slate-500">No documents yet.</p> : (
          <table className="mt-2 w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="py-1 font-medium">Document</th><th className="py-1 font-medium">Added</th><th className="py-1 font-medium">Share</th><th></th></tr></thead>
            <tbody>{docs.map((d) => (
              <tr key={d.id} className="border-t border-slate-100"><td className="py-2">{d.name}</td><td className="py-2 text-slate-500">{new Date(d.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                <td className="py-2"><input type="checkbox" checked={d.shared} onChange={() => toggleShared(d)} aria-label={`Share ${d.name}`} /></td>
                <td className="py-2 text-right"><button onClick={() => remove(d)} className="text-sm font-semibold text-red-700 hover:underline">Delete</button></td></tr>))}
            </tbody></table>
        )}
        <label className="mt-3 inline-block cursor-pointer border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800" style={{ borderRadius: 3 }}>{busy ? 'Uploading...' : 'Add documents'}<input type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = ''; }} /></label>
        <p className="mt-2 text-xs text-slate-500">PDF or image, up to 10 MB each. Only tick Share for documents you are happy for the buyer&apos;s conveyancer to see.</p>
        {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}
      </section>
      <section className="border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}>
        <h2 className="font-semibold text-slate-900">Private link</h2>
        <p className="mt-1 text-sm text-slate-600">Anyone with the link can open the shared documents while it is switched on. Switch it off to stop access straight away.</p>
        {on && link && <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="mt-2 w-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm" style={{ borderRadius: 3 }} />}
        <div className="mt-3 flex gap-2">
          {on ? <>
            <button onClick={() => { navigator.clipboard?.writeText(link); setMsg('Link copied.'); }} className="bg-[#124E50] px-3 py-1.5 text-sm font-semibold text-white" style={{ borderRadius: 3 }}>Copy link</button>
            <button onClick={() => setLink(false)} className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700" style={{ borderRadius: 3 }}>Stop sharing</button>
          </> : <button onClick={() => setLink(true)} className="bg-[#124E50] px-3 py-1.5 text-sm font-semibold text-white" style={{ borderRadius: 3 }}>Switch link on</button>}
        </div>
      </section>
    </div>
  );
}
