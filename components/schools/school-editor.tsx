'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { uploadImage, deleteImage } from '@/lib/upload';
import type { SchoolEvent, SchoolImage, SchoolProfile } from '@/lib/schools';

const input = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
const label = 'block text-sm font-medium text-slate-800';
const BADGE: Record<string, string> = { pending: 'bg-amber-100 text-amber-900', approved: 'bg-emerald-100 text-emerald-900', rejected: 'bg-red-100 text-red-800', draft: 'bg-slate-100 text-slate-700' };

export function SchoolEditor({ schoolId, draft, status, reviewNote, hasPublished, images }: {
  schoolId: string; draft: SchoolProfile; status: string; reviewNote: string | null; hasPublished: boolean; images: SchoolImage[];
}) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const [p, setP] = useState<SchoolProfile>(draft);
  const [events, setEvents] = useState<SchoolEvent[]>(draft.events || []);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const set = (k: keyof SchoolProfile, v: string) => setP((cur) => ({ ...cur, [k]: v }));
  const setEv = (i: number, k: keyof SchoolEvent, v: string) => setEvents((cur) => cur.map((e, j) => (j === i ? { ...e, [k]: v } : e)));

  const save = async (submit: boolean) => {
    setBusy(submit ? 'submit' : 'save');
    setErr('');
    setMsg('');
    const { error } = await sb.rpc('save_school_draft', { p_school_id: schoolId, p_draft: { ...p, events } });
    if (error) { setBusy(''); return setErr(error.message); }
    if (submit) {
      const r = await sb.rpc('submit_school_profile', { p_school_id: schoolId });
      if (r.error) { setBusy(''); return setErr(r.error.message); }
      setMsg('Sent for review. Check this page later to see the result.');
    } else setMsg('Draft saved. It is not public until you send it for review and it is approved.');
    setBusy('');
    router.refresh();
  };

  const addImage = async (kind: 'logo' | 'photo', file: File | undefined, caption: string) => {
    if (!file) return;
    setBusy('img');
    setErr('');
    setMsg('');
    try {
      const url = await uploadImage(file, `school-${schoolId}`);
      const { error } = await sb.rpc('add_school_image', { p_school_id: schoolId, p_kind: kind, p_url: url, p_caption: caption || null });
      if (error) { await deleteImage(url); throw new Error(error.message); }
      setMsg('Image uploaded. It will show once we have approved it.');
      router.refresh();
    } catch (e: any) {
      setErr(e.message || 'Upload failed');
    }
    setBusy('');
  };
  const removeImage = async (img: SchoolImage) => {
    setBusy('img');
    const { error } = await sb.rpc('delete_school_image', { p_image_id: img.id });
    if (!error) await deleteImage(img.url);
    setBusy('');
    if (error) return setErr(error.message);
    router.refresh();
  };

  const [cap, setCap] = useState('');
  return (
    <div className="mt-6 space-y-8">
      <section className="border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">Page text</h2>
          <span className={`rounded px-2 py-0.5 text-xs font-semibold ${BADGE[status] || BADGE.draft}`}>
            {status === 'pending' ? 'Waiting for review' : status === 'approved' ? 'Published' : status === 'rejected' ? 'Changes needed' : hasPublished ? 'Draft (earlier version is live)' : 'Draft'}
          </span>
        </div>
        {status === 'rejected' && reviewNote && <p className="mt-2 rounded bg-red-50 px-3 py-2 text-sm text-red-800">{reviewNote}</p>}
        <div className="mt-4 grid gap-4">
          <label className={label}>About the school
            <textarea value={p.about || ''} onChange={(e) => set('about', e.target.value)} rows={5} maxLength={2000} className={input} />
          </label>
          <label className={label}>Clubs and activities
            <textarea value={p.clubs || ''} onChange={(e) => set('clubs', e.target.value)} rows={3} maxLength={1000} className={input} />
          </label>
          <label className={label}>Facilities
            <textarea value={p.facilities || ''} onChange={(e) => set('facilities', e.target.value)} rows={3} maxLength={1000} className={input} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>Admissions page link
              <input value={p.admissions_url || ''} onChange={(e) => set('admissions_url', e.target.value)} placeholder="https://" className={input} />
            </label>
            <label className={label}>Prospectus link
              <input value={p.prospectus_url || ''} onChange={(e) => set('prospectus_url', e.target.value)} placeholder="https://" className={input} />
            </label>
            <label className={label}>Admissions email
              <input type="email" value={p.admissions_email || ''} onChange={(e) => set('admissions_email', e.target.value)} className={input} />
            </label>
            <label className={label}>Admissions phone
              <input value={p.admissions_phone || ''} onChange={(e) => set('admissions_phone', e.target.value)} className={input} />
            </label>
          </div>
          <p className="text-xs text-slate-500">Do not put catchment area claims here. Link to the council&apos;s admissions page or your own admissions policy instead. Please do not name pupils or staff.</p>
        </div>

        <h3 className="mt-6 text-base font-bold text-slate-900">Open days and events</h3>
        <div className="mt-2 space-y-3">
          {events.map((ev, i) => (
            <div key={i} className="grid gap-3 border border-slate-200 p-3 sm:grid-cols-2">
              <label className={label}>Title<input value={ev.title} onChange={(e) => setEv(i, 'title', e.target.value)} maxLength={100} className={input} /></label>
              <label className={label}>Date<input type="date" value={ev.date} onChange={(e) => setEv(i, 'date', e.target.value)} className={input} /></label>
              <label className={label}>Time (optional)<input value={ev.time || ''} onChange={(e) => setEv(i, 'time', e.target.value)} maxLength={40} placeholder="9:30am to 11am" className={input} /></label>
              <label className={label}>Link to book (optional)<input value={ev.link || ''} onChange={(e) => setEv(i, 'link', e.target.value)} placeholder="https://" className={input} /></label>
              <label className={`${label} sm:col-span-2`}>Note (optional)<input value={ev.note || ''} onChange={(e) => setEv(i, 'note', e.target.value)} maxLength={300} className={input} /></label>
              <button type="button" onClick={() => setEvents((c) => c.filter((_, j) => j !== i))} className="justify-self-start text-sm font-medium text-red-700 hover:underline">Remove this event</button>
            </div>
          ))}
          {events.length < 6 && (
            <button type="button" onClick={() => setEvents((c) => [...c, { title: '', date: '' }])} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:border-slate-900">Add an event</button>
          )}
        </div>

        {err && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}
        {msg && <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button disabled={!!busy} onClick={() => save(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 disabled:opacity-60">Save draft</button>
          <button disabled={!!busy} onClick={() => save(true)} className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Save and send for review</button>
        </div>
      </section>

      <section className="border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-slate-900">Logo and photos</h2>
        <p className="mt-1 text-sm text-slate-700">
          Photos of buildings, grounds and other structures only. <b>No photos of children, and no photos in which a child can be recognised.</b> Every image is checked by us before it appears.
          Upload only images you own or have permission to use. You can have one logo and up to 8 photos.
        </p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {images.map((im) => (
            <li key={im.id} className="border border-slate-200 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.url} alt={im.caption || ''} className="h-32 w-full object-cover" />
              <p className="mt-1 truncate text-xs text-slate-600">{im.kind === 'logo' ? 'Logo' : im.caption || 'Photo'}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${BADGE[im.status || 'pending']}`}>{im.status === 'approved' ? 'Live' : im.status === 'rejected' ? 'Not accepted' : 'Waiting for review'}</span>
                <button disabled={busy === 'img'} onClick={() => removeImage(im)} className="text-xs font-medium text-red-700 hover:underline">Remove</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={label}>Add a photo of a building or grounds
            <input value={cap} onChange={(e) => setCap(e.target.value)} maxLength={150} placeholder="Short description, for example: Main building from the front" className={input} />
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy === 'img'} onChange={(e) => { addImage('photo', e.target.files?.[0], cap); setCap(''); e.target.value = ''; }} className="mt-2 text-sm" />
          </label>
          <label className={label}>Add or replace the logo
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy === 'img'} onChange={(e) => { addImage('logo', e.target.files?.[0], ''); e.target.value = ''; }} className="mt-2 block text-sm" />
          </label>
        </div>
      </section>
    </div>
  );
}
