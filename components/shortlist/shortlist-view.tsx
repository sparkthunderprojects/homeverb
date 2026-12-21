'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Copy, Trash2, Star, Check } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { formatPrice } from '@/lib/property-utils';
import { getName, setName, rememberShortlist } from '@/components/shortlist/store';

type Vote = { voter: string; score: number | null; comment: string | null };
type Item = { id: string; property_id: string; added_by: string | null; votes: Vote[] };
type Prop = { id: string; title: string | null; address_line_1: string | null; town: string | null; postcode: string | null; price: number | null; display_price: string | null; listing_type: string; bedrooms: number | null; property_images: { url: string; position: number }[] };

export function ShortlistView({ token }: { token: string }) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [name, setListName] = useState('');
  const [items, setItems] = useState<Item[] | null>(null);
  const [props, setProps] = useState<Record<string, Prop>>({});
  const [me, setMe] = useState('');
  const [copied, setCopied] = useState(false);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    const { data } = await sb.rpc('shortlist_get', { p_token: token });
    if (!data) return setMissing(true);
    const d = data as { name: string; items: Item[] };
    setListName(d.name); setItems(d.items);
    rememberShortlist(token, d.name);
    const ids = d.items.map((i) => i.property_id);
    if (ids.length) {
      const { data: ps } = await sb.from('properties').select('id,title,address_line_1,town,postcode,price,display_price,listing_type,bedrooms,property_images(url,position)').in('id', ids);
      setProps(Object.fromEntries((ps || []).map((p: any) => [p.id, p as Prop])));
    }
  }, [sb, token]);

  useEffect(() => { setMe(getName()); load(); }, [load]);

  const avg = (i: Item) => { const s = i.votes.map((v) => v.score).filter((x): x is number => x != null); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : null; };
  const sorted = useMemo(() => (items || []).slice().sort((a, b) => (avg(b) ?? -1) - (avg(a) ?? -1)), [items]);

  const vote = async (item: Item, score: number | null, comment: string | null) => {
    if (!me.trim()) { alert('Add your name at the top first, so others can see who scored.'); return; }
    setName(me);
    const mine = item.votes.find((v) => v.voter === me.trim());
    await sb.rpc('shortlist_vote', { p_token: token, p_item: item.id, p_voter: me.trim(), p_score: score ?? mine?.score ?? null, p_comment: comment ?? mine?.comment ?? null });
    load();
  };
  const remove = async (id: string) => { await sb.rpc('shortlist_remove', { p_token: token, p_item: id }); load(); };
  const copy = async () => { try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} };

  if (missing) return <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">We couldn&apos;t find that shortlist. Check the link, or <Link href="/shortlist" className="font-semibold text-teal-700 hover:underline">start a new one</Link>.</p>;
  if (!items) return <p className="text-sm text-slate-500">Loading…</p>;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{name}</h1>
          <p className="text-sm text-slate-500">{items.length} {items.length === 1 ? 'home' : 'homes'}, ranked by average score</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input value={me} onChange={(e) => setMe(e.target.value)} onBlur={() => setName(me)} placeholder="Your name" maxLength={40} className="w-36 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600" aria-label="Your name" />
          <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-3 py-2 text-sm font-semibold text-white">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Link copied' : 'Copy link to share'}</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(`Have a look at our home shortlist: ${typeof window !== 'undefined' ? window.location.href : ''}`)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700">WhatsApp</a>
        </div>
      </div>

      {items.length === 0 && <p className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Nothing here yet. Open a home and choose &ldquo;Add to shared shortlist&rdquo;. <Link href="/properties" className="font-semibold text-teal-700 hover:underline">Browse homes</Link></p>}

      <ul className="mt-5 space-y-3">
        {sorted.map((item) => {
          const p = props[item.property_id];
          const a = avg(item);
          const mine = item.votes.find((v) => v.voter === me.trim());
          const img = p?.property_images?.slice().sort((x, y) => x.position - y.position)[0]?.url;
          return (
            <li key={item.id} className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
              <div className="flex gap-3">
                {img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="" className="h-24 w-32 shrink-0 rounded-lg object-cover" /> : <div className="h-24 w-32 shrink-0 rounded-lg bg-slate-100" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/properties/${item.property_id}`} className="block truncate font-semibold text-slate-900 hover:text-teal-700">{p ? formatPrice(p) : 'Loading…'}</Link>
                      <p className="truncate text-sm text-slate-600">{p ? [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ') : ''}</p>
                      {item.added_by && <p className="text-xs text-slate-400">Added by {item.added_by}</p>}
                    </div>
                    <div className="text-right">
                      {a != null && <p className="flex items-center justify-end gap-1 text-lg font-bold text-slate-900"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{a.toFixed(1)}</p>}
                      <button onClick={() => remove(item.id)} className="mt-1 text-slate-400 hover:text-red-600" aria-label="Remove from shortlist"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-1" role="group" aria-label="Your score">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => vote(item, n, null)} aria-label={`${n} out of 5`} className="p-0.5"><Star className={`h-5 w-5 ${mine?.score && n <= mine.score ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} /></button>
                    ))}
                    <span className="ml-1 text-xs text-slate-500">Your score</span>
                  </div>
                </div>
              </div>
              {item.votes.some((v) => v.comment) && (
                <ul className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-sm">
                  {item.votes.filter((v) => v.comment).map((v) => (<li key={v.voter} className="text-slate-700"><span className="font-semibold">{v.voter}{v.score ? ` (${v.score}/5)` : ''}:</span> {v.comment}</li>))}
                </ul>
              )}
              <CommentBox initial={mine?.comment || ''} onSave={(c) => vote(item, null, c)} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CommentBox({ initial, onSave }: { initial: string; onSave: (c: string) => void }) {
  const [v, setV] = useState(initial);
  useEffect(() => setV(initial), [initial]);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(v); }} className="mt-2 flex gap-2">
      <input value={v} onChange={(e) => setV(e.target.value)} maxLength={500} placeholder="Add a comment (e.g. loved the garden, kitchen too small)" className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-teal-600" />
      <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:border-teal-400">Save</button>
    </form>
  );
}
