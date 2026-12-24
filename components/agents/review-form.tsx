'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { FormNotice } from '@/components/ui/form-notice';

export function ReviewForm({ token, agencyName, personName }: { token: string; agencyName: string; personName: string | null }) {
  const [rating, setRating] = useState(0);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [err, setErr] = useState('');
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr('');
    if (!rating) return setErr('Choose a star rating.');
    const f = new FormData(e.currentTarget);
    setState('busy');
    const { error } = await createSupabaseBrowserClient().rpc('submit_review', { p_token: token, p_rating: rating, p_name: String(f.get('name') || ''), p_body: String(f.get('body') || '') });
    if (error) { setState('idle'); return setErr('That did not send. Check your review is at least 20 characters, or ask the agency for a new link.'); }
    setState('done');
  };
  if (state === 'done') return <p className="mt-6 bg-emerald-50 p-4 text-emerald-900">Thank you. Your review is now on the {agencyName} page.</p>;
  return (
    <form onSubmit={submit} className="mt-6 space-y-5">
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Your rating</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-pressed={rating === n} aria-label={`${n} star${n === 1 ? '' : 's'}`} className="p-1">
              <svg width="34" height="34" viewBox="0 0 20 20"><path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7z" fill={n <= rating ? '#124E50' : 'none'} stroke="#124E50" strokeWidth="1.2" strokeLinejoin="round" /></svg>
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-semibold text-slate-900">Your review
        <textarea name="body" required minLength={20} maxLength={2000} rows={6} placeholder={`How was it dealing with ${personName || agencyName}? What went well, and what could be better?`} className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900" />
      </label>
      <label className="block text-sm font-semibold text-slate-900">Your name
        <input name="name" required minLength={2} maxLength={60} className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900" />
        <span className="mt-1 block text-xs font-normal text-slate-500">Only your first name and last initial are shown.</span>
      </label>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      <FormNotice kind="review" />
      <button disabled={state === 'busy'} className="bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{state === 'busy' ? 'Sending…' : 'Publish my review'}</button>
    </form>
  );
}
