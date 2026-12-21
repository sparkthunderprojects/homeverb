'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { slugify } from '@/lib/slug';

export function AdviserForm({ brokerId, adviser }: { brokerId: string; adviser?: any }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const s = (v: unknown) => (v == null ? '' : String(v));
  const [f, setF] = useState({
    full_name: s(adviser?.full_name), job_title: s(adviser?.job_title), bio: s(adviser?.bio), phone: s(adviser?.phone), email: s(adviser?.email),
    languages: (adviser?.languages || []).join(', '), areas: (adviser?.areas || []).join(', '), qualifications: s(adviser?.qualifications),
    years_experience: s(adviser?.years_experience), is_public: adviser ? !!adviser.is_public : true,
  });
  const [photo] = useState<string>(s(adviser?.photo_url));
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const list = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 20);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      let photoUrl = photo || null;
      if (file) {
        if (!file.type.startsWith('image/') || file.size > 5_000_000) throw new Error('Choose an image under 5 MB.');
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const path = `${brokerId}/advisers/${Date.now()}.${ext}`;
        const { error: ue } = await sb.storage.from('homeverb-listings').upload(path, file, { contentType: file.type });
        if (ue) throw new Error(`Photo upload failed: ${ue.message}`);
        photoUrl = sb.storage.from('homeverb-listings').getPublicUrl(path).data.publicUrl;
      }
      const row = {
        broker_id: brokerId, full_name: f.full_name.trim(), job_title: f.job_title.trim() || null, bio: f.bio.trim() || null,
        phone: f.phone.trim() || null, email: f.email.trim() || null, languages: list(f.languages), areas: list(f.areas),
        qualifications: f.qualifications.trim() || null, years_experience: f.years_experience === '' ? null : Number(f.years_experience),
        is_public: f.is_public, photo_url: photoUrl, updated_at: new Date().toISOString(),
      };
      if (adviser) {
        const { error } = await sb.from('broker_advisers').update(row).eq('id', adviser.id);
        if (error) throw new Error(error.message);
      } else {
        const base = slugify(f.full_name);
        let done = false;
        for (let i = 0; i < 4 && !done; i++) {
          const slug = i === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
          const { error } = await sb.from('broker_advisers').insert({ ...row, slug });
          if (!error) done = true;
          else if (error.code !== '23505') throw new Error(error.message);
        }
        if (!done) throw new Error('Could not create a unique web address for this profile.');
      }
      router.push('/broker/advisers');
      router.refresh();
    } catch (e: any) {
      setErr(e.message || 'Something went wrong');
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this adviser profile?')) return;
    setBusy(true);
    const { error } = await sb.from('broker_advisers').delete().eq('id', adviser.id);
    if (error) { setErr('Could not delete that profile.'); setBusy(false); return; }
    router.push('/broker/advisers'); router.refresh();
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const label = 'block text-xs font-medium text-slate-600';
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{err}</p>}
      <label className={label}>Full name<input required className={input} value={f.full_name} onChange={(e) => set('full_name', e.target.value)} maxLength={120} /></label>
      <label className={label}>Job title<input className={input} value={f.job_title} onChange={(e) => set('job_title', e.target.value)} placeholder="e.g. Senior Mortgage Adviser" /></label>
      <label className={`${label} sm:col-span-2`}>About them<textarea rows={4} maxLength={2000} className={input} value={f.bio} onChange={(e) => set('bio', e.target.value)} /></label>
      <label className={label}>Phone<input type="tel" className={input} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></label>
      <label className={label}>Email<input type="email" className={input} value={f.email} onChange={(e) => set('email', e.target.value)} /></label>
      <label className={label}>Languages (comma separated)<input className={input} value={f.languages} onChange={(e) => set('languages', e.target.value)} /></label>
      <label className={label}>Areas covered (comma separated)<input className={input} value={f.areas} onChange={(e) => set('areas', e.target.value)} /></label>
      <label className={label}>Qualifications<input className={input} value={f.qualifications} onChange={(e) => set('qualifications', e.target.value)} placeholder="e.g. CeMAP" /></label>
      <label className={label}>Years of experience<input type="number" min={0} max={70} className={input} value={f.years_experience} onChange={(e) => set('years_experience', e.target.value)} /></label>
      <label className={`${label} sm:col-span-2`}>Photo<input type="file" accept="image/*" className="mt-1 block text-sm" onChange={(e) => setFile(e.target.files?.[0] || null)} />{photo && !file && <span className="text-xs text-slate-500">A photo is already saved. Choose a file to replace it.</span>}</label>
      <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" checked={f.is_public} onChange={(e) => set('is_public', e.target.checked)} /> Show this profile publicly</label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={busy} className="rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : adviser ? 'Save changes' : 'Add adviser'}</button>
        {adviser && <button type="button" onClick={remove} disabled={busy} className="text-sm font-medium text-red-700 hover:underline">Delete</button>}
      </div>
    </form>
  );
}
