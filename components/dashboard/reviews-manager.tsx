'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';
import { CopyField } from '@/components/dashboard/copy-field';
import { Stars } from '@/components/agents/stars';

type Review = { id: string; rating: number; body: string; reviewer_name: string; kind: string; reply: string | null; created_at: string; profile_id: string | null };
const input = 'w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';

export function ReviewsManager({ reviews, people, base }: { reviews: Review[]; people: { id: string; name: string }[]; base: string }) {
  const router = useRouter();
  const [link, setLink] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const name = new Map(people.map((p) => [p.id, p.name]));

  const invite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr(''); setLink(''); setBusy(true);
    const f = new FormData(e.currentTarget);
    const { data, error } = await createSupabaseBrowserClient().rpc('create_review_invite', { p_profile: String(f.get('person') || '') || null, p_kind: String(f.get('kind')), p_label: String(f.get('label') || '') });
    setBusy(false);
    if (error || !data) return setErr('Could not make a link. You can create up to 50 a day.');
    setLink(`${base}/review/${data}`);
  };
  const reply = async (id: string, text: string) => {
    const { error } = await createSupabaseBrowserClient().rpc('reply_to_review', { p_id: id, p_reply: text });
    if (error) return setErr('Could not save that reply.');
    bumpPublicData();
    router.refresh();
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section>
        <h2 className="ag-display border-b pb-2 text-xl font-semibold text-slate-900 ag-rule">Reviews</h2>
        {reviews.length === 0 ? <p className="py-4 text-sm text-slate-500">No reviews yet. Make a link on the right and send it to a recent client.</p> : (
          <ul className="divide-y divide-slate-100">
            {reviews.map((r) => (
              <li key={r.id} className="py-4 text-sm">
                <div className="flex flex-wrap items-center gap-x-3"><Stars value={r.rating} /><b className="text-slate-900">{r.reviewer_name}</b><span className="text-slate-500">{new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}{r.profile_id && name.get(r.profile_id) ? `, about ${name.get(r.profile_id)}` : ''}</span></div>
                <p className="mt-1 whitespace-pre-line text-slate-700">{r.body}</p>
                <form onSubmit={(e) => { e.preventDefault(); reply(r.id, String(new FormData(e.currentTarget).get('reply') || '')); }} className="mt-2 flex gap-2">
                  <input name="reply" defaultValue={r.reply || ''} placeholder="Reply publicly (optional)" maxLength={1000} className={input} aria-label="Public reply" />
                  <button className="ag-btn-quiet shrink-0 px-3 py-2 text-sm">{r.reply ? 'Update' : 'Reply'}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      </section>
      <aside>
        <h2 className="ag-display border-b pb-2 text-xl font-semibold text-slate-900 ag-rule">Ask for a review</h2>
        <p className="mt-3 text-sm text-slate-600">Make a one-time link, then send it by email or text to a client. Reviews appear straight away. You can reply to them but not edit or remove them, and that is what makes them believable.</p>
        <form onSubmit={invite} className="mt-4 space-y-3">
          <label className="block text-sm font-medium text-slate-700">They were a<select name="kind" className={`${input} mt-1`}><option value="sale">Seller</option><option value="let">Landlord</option><option value="buy">Buyer</option><option value="rent">Tenant</option></select></label>
          <label className="block text-sm font-medium text-slate-700">About<select name="person" className={`${input} mt-1`}><option value="">The agency as a whole</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="block text-sm font-medium text-slate-700">Who is it for? (only you see this)<input name="label" maxLength={80} placeholder="Mrs Patel, 14 Elm Road" className={`${input} mt-1`} /></label>
          <button disabled={busy} className="ag-btn w-full px-4 py-2.5 text-sm disabled:opacity-60">{busy ? 'Making link…' : 'Make a review link'}</button>
        </form>
        {link && <div className="mt-4"><p className="mb-1 text-sm font-medium text-slate-900">Send this link. It works once.</p><CopyField value={link} /></div>}
      </aside>
    </div>
  );
}
