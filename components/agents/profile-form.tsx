'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { slugify } from '@/lib/slug';

type Branch = { id: string; name: string };

export function ProfileForm({ agencyId, userId, branches, profile }: { agencyId: string; userId: string; branches: Branch[]; profile?: any }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const editing = Boolean(profile);
  const s = (v: unknown) => (v == null ? '' : String(v));
  const [f, setF] = useState({
    full_name: s(profile?.full_name), job_title: s(profile?.job_title), branch_id: s(profile?.branch_id), bio: s(profile?.bio),
    phone: s(profile?.phone), email: s(profile?.email), languages: (profile?.languages || []).join(', '), areas: (profile?.areas || []).join(', '),
    qualifications: s(profile?.qualifications), years_experience: s(profile?.years_experience), is_public: profile ? !!profile.is_public : true,
    is_me: profile ? profile.user_id === userId : false,
  });
  const [photo, setPhoto] = useState<string>(s(profile?.photo_url));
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
        const path = `${agencyId}/profiles/${Date.now()}.${ext}`;
        const { error: ue } = await sb.storage.from('homeverb-listings').upload(path, file, { contentType: file.type });
        if (ue) throw new Error(`Photo upload failed: ${ue.message}`);
        photoUrl = sb.storage.from('homeverb-listings').getPublicUrl(path).data.publicUrl;
      }
      const row = {
        agency_id: agencyId, branch_id: f.branch_id || null, full_name: f.full_name.trim(), job_title: f.job_title.trim() || null, bio: f.bio.trim() || null,
        phone: f.phone.trim() || null, email: f.email.trim() || null, languages: list(f.languages), areas: list(f.areas), qualifications: f.qualifications.trim() || null,
        years_experience: f.years_experience === '' ? null : Number(f.years_experience), is_public: f.is_public, photo_url: photoUrl,
        user_id: f.is_me ? userId : profile?.user_id && profile.user_id !== userId ? profile.user_id : null,
        updated_at: new Date().toISOString(),
      };
      if (editing) {
        const { error } = await sb.from('agent_profiles').update(row).eq('id', profile.id);
        if (error) throw new Error(error.message);
      } else {
        const base = slugify(f.full_name);
        let done = false;
        for (let i = 0; i < 4 && !done; i++) {
          const slug = i === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
          const { error } = await sb.from('agent_profiles').insert({ ...row, slug });
          if (!error) done = true;
          else if (error.code !== '23505') throw new Error(error.message);
        }
        if (!done) throw new Error('Could not create a unique web address for this profile.');
      }
      router.push('/dashboard/team');
      router.refresh();
    } catch (e: any) {
      setErr(e.message || 'Something went wrong');
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this profile? Listings linked to it will simply have no named agent.')) return;
    setBusy(true);
    const { error } = await sb.from('agent_profiles').delete().eq('id', profile.id);
    if (error) { setErr('Could not delete that profile.'); setBusy(false); return; }
    router.push('/dashboard/team'); router.refresh();
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const label = 'block text-xs font-medium text-slate-600';
  return (
    <form onSubmit={submit} className="space-y-5">
      {err && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}
      <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <div className="flex items-center gap-4 sm:col-span-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {(file || photo) ? <img src={file ? URL.createObjectURL(file) : photo} alt="" className="h-20 w-20 rounded-full object-cover" /> : <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-xs text-slate-400">No photo</div>}
          <label className={label}>Photo<input type="file" accept="image/*" className="mt-1 block text-xs" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
        </div>
        <label className={label}>Full name<input required className={input} value={f.full_name} onChange={(e) => set('full_name', e.target.value)} maxLength={120} /></label>
        <label className={label}>Job title<input className={input} placeholder="Senior Sales Negotiator" value={f.job_title} onChange={(e) => set('job_title', e.target.value)} /></label>
        <label className={label}>Branch
          <select className={input} value={f.branch_id} onChange={(e) => set('branch_id', e.target.value)}><option value="">Not set</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
        </label>
        <label className={label}>Years in property<input type="number" min={0} max={70} className={input} value={f.years_experience} onChange={(e) => set('years_experience', e.target.value)} /></label>
        <label className={label}>Direct phone<input type="tel" className={input} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></label>
        <label className={label}>Email (shown on the profile)<input type="email" className={input} value={f.email} onChange={(e) => set('email', e.target.value)} /></label>
        <label className={`${label} sm:col-span-2`}>About them<textarea rows={5} maxLength={2000} className={input} placeholder="Who they are, the areas they know best, how they work with buyers and sellers." value={f.bio} onChange={(e) => set('bio', e.target.value)} /></label>
        <label className={label}>Areas covered (comma separated)<input className={input} placeholder="Headingley, Chapel Allerton, LS6" value={f.areas} onChange={(e) => set('areas', e.target.value)} /></label>
        <label className={label}>Languages spoken (comma separated)<input className={input} placeholder="English, Urdu" value={f.languages} onChange={(e) => set('languages', e.target.value)} /></label>
        <label className={`${label} sm:col-span-2`}>Qualifications and memberships<input className={input} placeholder="e.g. NAEA Propertymark" value={f.qualifications} onChange={(e) => set('qualifications', e.target.value)} /></label>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={f.is_public} onChange={(e) => set('is_public', e.target.checked)} className="h-4 w-4" /> Show this profile publicly</label>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={f.is_me} onChange={(e) => set('is_me', e.target.checked)} className="h-4 w-4" /> This is my own profile</label>
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className="rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : editing ? 'Save profile' : 'Create profile'}</button>
        <Link href="/dashboard/team" className="text-sm font-medium text-slate-600 hover:underline">Cancel</Link>
        {editing && <button type="button" onClick={remove} disabled={busy} className="ml-auto text-sm font-medium text-red-600 hover:underline">Delete profile</button>}
      </div>
    </form>
  );
}
