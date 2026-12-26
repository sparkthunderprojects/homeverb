export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { MoveStage, MoveChecklist } from '@/components/my-move/move-panels';
import { MOVE_STAGE_KEYS, MOVE_ITEM_KEYS, OFFER_LABEL, VIEWING_LABEL } from '@/lib/my-move';
import { formatMoney } from '@/lib/property-utils';

export const metadata: Metadata = { title: 'My move | Homeverb', robots: { index: false, follow: false } };

const when = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const whenTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default async function MyMovePage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login?redirect=/my-move');

  const [mm, offersRes, viewsRes, savedRes, searchesRes] = await Promise.all([
    supabase.from('my_move').select('stage, done').eq('user_id', user.id).maybeSingle(),
    supabase.rpc('my_offers'),
    supabase.rpc('my_viewings'),
    supabase.from('user_saved').select('property_id').eq('user_id', user.id).order('created_at', { ascending: false }).limit(60),
    supabase.rpc('my_saved_searches'),
  ]);
  const stage = MOVE_STAGE_KEYS.includes((mm.data as any)?.stage) ? (mm.data as any).stage : 'searching';
  const done = (((mm.data as any)?.done as string[]) || []).filter((k) => MOVE_ITEM_KEYS.includes(k));
  const offers = ((offersRes.data as any[]) || []);
  const views = ((viewsRes.data as any[]) || []).filter((v) => v.status !== 'cancelled');
  const savedIds = ((savedRes.data as any[]) || []).map((r) => r.property_id as string);
  const searches = ((searchesRes.data as any[]) || []);

  const ids = Array.from(new Set([...offers.map((o) => o.property_id), ...views.map((v) => v.property_id), ...savedIds.slice(0, 6)].filter(Boolean)));
  const { data: ps } = ids.length ? await supabase.from('properties').select('id, title, address_line_1, town, postcode, price, bedrooms, property_type').in('id', ids) : { data: [] as any[] };
  const prop = new Map((ps || []).map((p: any) => [p.id, p]));
  const label = (id: string) => { const p = prop.get(id); return p ? [p.address_line_1 || p.title, p.town].filter(Boolean).join(', ') : 'A home on Homeverb'; };

  const now = Date.now();
  const coming = [
    ...views.filter((v) => v.status === 'booked' && new Date(v.starts_at).getTime() >= now).map((v) => ({ at: v.starts_at as string, title: whenTime(v.starts_at), sub: `Viewing, ${label(v.property_id)}` })),
    ...offers.filter((o) => o.response_deadline && new Date(o.response_deadline).getTime() >= now && ['new', 'passed_on', 'countered'].includes(o.status)).map((o) => ({ at: o.response_deadline as string, title: when(o.response_deadline), sub: `Reply expected on your offer, ${label(o.property_id)}` })),
  ].sort((a, b) => a.at.localeCompare(b.at)).slice(0, 5);

  type Row = { key: string; at: string; id: string; text: string; status: string };
  const rows: Row[] = [
    ...offers.map((o) => ({ key: `o${o.id}`, at: o.created_at, id: o.property_id, text: `Your offer: ${formatMoney(o.amount)} · sent ${when(o.created_at)}`, status: OFFER_LABEL[o.status] || 'Sent to the agent' })),
    ...views.map((v) => ({ key: `v${v.id}`, at: v.starts_at, id: v.property_id, text: new Date(v.starts_at).getTime() >= now ? `Viewing: ${whenTime(v.starts_at)}` : `Viewing on ${when(v.starts_at)}`, status: VIEWING_LABEL[v.status] || v.status })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <p className="text-sm text-slate-500">Signed in as {user.email}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">My move</h1>
        <p className="mt-1 text-slate-600">Your offers, viewings, saved homes and list in one place. Only you can see this page.</p>
        <div className="mt-6"><MoveStage userId={user.id} stage={stage} /></div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-bold text-slate-900">Offers and viewings</h2>
              {rows.length === 0 ? <p className="mt-2 text-sm text-slate-600">Nothing yet. When you book a viewing or make an offer on a home, it appears here. Offers and viewings made with <b>{user.email}</b> are matched to this page.</p> : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {rows.map((r) => (
                    <li key={r.key} className="flex items-start justify-between gap-4 py-3">
                      <div className="min-w-0"><Link href={`/properties/${r.id}`} className="font-semibold text-slate-900 hover:text-teal-700">{label(r.id)}</Link><p className="text-sm text-slate-600">{r.text}</p></div>
                      <span className="shrink-0 text-sm font-semibold text-[#124E50]">{r.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-baseline justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Saved homes</h2><span className="text-sm"><Link href="/account" className="text-teal-700 hover:underline">All saved homes</Link>{savedIds.length > 1 && <> · <Link href="/compare" className="text-teal-700 hover:underline">Compare</Link></>}</span></div>
              {savedIds.length === 0 ? <p className="mt-2 text-sm text-slate-600">Tap the heart on a listing to save it.</p> : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {savedIds.slice(0, 6).map((id) => { const p: any = prop.get(id); return (
                    <li key={id} className="py-3"><Link href={`/properties/${id}`} className="font-semibold text-slate-900 hover:text-teal-700">{label(id)}</Link>{p && <p className="text-sm text-slate-600">{[p.price ? formatMoney(p.price) : null, p.bedrooms != null ? `${p.bedrooms} bed` : null, p.property_type].filter(Boolean).join(' · ')}</p>}</li>
                  ); })}
                </ul>
              )}
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-baseline justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Saved searches</h2><Link href="/account" className="text-sm text-teal-700 hover:underline">Manage alerts</Link></div>
              {searches.length === 0 ? <p className="mt-2 text-sm text-slate-600">Use &ldquo;Save search&rdquo; on the results page to get alerts.</p> : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {searches.map((s: any) => <li key={s.id} className="py-3"><Link href={`/properties?${s.params}`} className="font-semibold text-slate-900 hover:text-teal-700">{s.label || 'Saved search'}</Link><p className="text-sm text-slate-600">{s.frequency} alerts</p></li>)}
                </ul>
              )}
            </section>
          </div>
          <aside className="space-y-6">
            <MoveChecklist userId={user.id} done={done} />
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-bold text-slate-900">Coming up</h2>
              {coming.length === 0 ? <p className="mt-2 text-sm text-slate-600">No booked viewings or offer replies due.</p> : (
                <ul className="mt-3 divide-y divide-slate-100">{coming.map((c, i) => <li key={i} className="py-3"><p className="font-semibold text-slate-900">{c.title}</p><p className="text-sm text-slate-600">{c.sub}</p></li>)}</ul>
              )}
            </section>
          </aside>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
