'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';
import type { SchoolProfile } from '@/lib/schools';

export type ClaimRow = { id: string; school_id: string; name: string; path: string; website: string; email: string; note: string | null; match: boolean; created_at: string; status?: string };
export type ProfileRow = { school_id: string; name: string; path: string; draft: SchoolProfile; submitted_at: string | null };
export type ImageRow = { id: string; school_id: string; name: string; path: string; url: string; kind: string; caption: string | null };

const btnOk = 'rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60';
const btnNo = 'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-60';

export function SchoolReview({ claims, profiles, images, approved }: { claims: ClaimRow[]; profiles: ProfileRow[]; images: ImageRow[]; approved: ClaimRow[] }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const run = async (key: string, fn: () => PromiseLike<{ error: { message: string } | null }>) => {
    setBusy(key);
    setErr('');
    const { error } = await fn();
    setBusy('');
    if (error) return setErr(error.message);
    bumpPublicData();
    router.refresh();
  };

  return (
    <div className="space-y-8">
      {err && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}

      <section>
        <h2 className="text-lg font-bold text-slate-900">Claims waiting ({claims.length})</h2>
        {!claims.length && <p className="mt-1 text-sm text-slate-600">None.</p>}
        <ul className="mt-2 space-y-3">
          {claims.map((c) => (
            <li key={c.id} className="border border-slate-200 bg-white p-4">
              <p className="font-semibold text-slate-900"><Link href={c.path} className="hover:underline" target="_blank">{c.name}</Link></p>
              <p className="text-sm text-slate-700">{c.email}{c.note ? ` · ${c.note}` : ''}</p>
              <p className="text-xs text-slate-500">School website: {c.website || 'none on record'}</p>
              <p className={`mt-1 text-sm font-semibold ${c.match ? 'text-emerald-700' : 'text-amber-700'}`}>{c.match ? 'The email is on the school website domain.' : 'The email does not match the school website domain. Check before approving.'}</p>
              <div className="mt-3 flex gap-2">
                <button disabled={busy === c.id} onClick={() => run(c.id, () => sb.rpc('review_school_claim', { p_claim_id: c.id, p_approve: true }))} className={btnOk}>Approve</button>
                <button disabled={busy === c.id} onClick={() => run(c.id, () => sb.rpc('review_school_claim', { p_claim_id: c.id, p_approve: false }))} className={btnNo}>Reject</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-900">Page text waiting ({profiles.length})</h2>
        {!profiles.length && <p className="mt-1 text-sm text-slate-600">None.</p>}
        <ul className="mt-2 space-y-3">
          {profiles.map((p) => (
            <li key={p.school_id} className="border border-slate-200 bg-white p-4">
              <p className="font-semibold text-slate-900"><Link href={p.path} className="hover:underline" target="_blank">{p.name}</Link></p>
              <dl className="mt-2 space-y-1 text-sm text-slate-700">
                {(['about', 'clubs', 'facilities', 'admissions_email', 'admissions_phone', 'admissions_url', 'prospectus_url'] as const).map((k) => p.draft[k] ? (
                  <div key={k}><dt className="inline font-semibold">{k.replace('_', ' ')}: </dt><dd className="inline whitespace-pre-wrap break-words">{p.draft[k]}</dd></div>
                ) : null)}
                {(p.draft.events || []).map((e, i) => (
                  <div key={i}><dt className="inline font-semibold">event: </dt><dd className="inline">{e.title}, {e.date}{e.time ? `, ${e.time}` : ''}{e.note ? `, ${e.note}` : ''}{e.link ? `, ${e.link}` : ''}</dd></div>
                ))}
              </dl>
              <input value={notes[p.school_id] || ''} onChange={(e) => setNotes({ ...notes, [p.school_id]: e.target.value })} placeholder="If rejecting: what needs to change" className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <div className="mt-2 flex gap-2">
                <button disabled={busy === p.school_id} onClick={() => run(p.school_id, () => sb.rpc('review_school_profile', { p_school_id: p.school_id, p_approve: true }))} className={btnOk}>Approve and publish</button>
                <button disabled={busy === p.school_id} onClick={() => run(p.school_id, () => sb.rpc('review_school_profile', { p_school_id: p.school_id, p_approve: false, p_note: notes[p.school_id] || null }))} className={btnNo}>Send back</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-900">Images waiting ({images.length})</h2>
        <p className="text-sm text-slate-600">Approve only buildings, grounds and structures. Reject any image that shows a child, a recognisable person, a car number plate, or anything not owned by the school.</p>
        {!images.length && <p className="mt-1 text-sm text-slate-600">None.</p>}
        <ul className="mt-3 grid gap-4 sm:grid-cols-2">
          {images.map((im) => (
            <li key={im.id} className="border border-slate-200 bg-white p-3">
              <a href={im.url} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt="" className="h-52 w-full object-contain bg-slate-100" />
              </a>
              <p className="mt-2 text-sm font-semibold text-slate-900"><Link href={im.path} target="_blank" className="hover:underline">{im.name}</Link> · {im.kind}</p>
              {im.caption && <p className="text-xs text-slate-600">{im.caption}</p>}
              <div className="mt-2 flex gap-2">
                <button disabled={busy === im.id} onClick={() => run(im.id, () => sb.rpc('review_school_image', { p_image_id: im.id, p_approve: true }))} className={btnOk}>Approve</button>
                <button disabled={busy === im.id} onClick={() => run(im.id, () => sb.rpc('review_school_image', { p_image_id: im.id, p_approve: false }))} className={btnNo}>Reject</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-900">Schools with an approved manager ({approved.length})</h2>
        <ul className="mt-2 divide-y divide-slate-200 border border-slate-200 bg-white">
          {approved.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
              <span><Link href={c.path} target="_blank" className="font-semibold text-teal-800 hover:underline">{c.name}</Link> · {c.email}</span>
              <button disabled={busy === c.id} onClick={() => run(c.id, () => sb.rpc('review_school_claim', { p_claim_id: c.id, p_approve: false }))} className={btnNo}>Remove access</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
