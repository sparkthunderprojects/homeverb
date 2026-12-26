export const runtime = 'edge';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AgentNav } from '@/components/layout/agent-nav';
import { agentPage, addressOf } from '@/lib/agent-page';
import { formatMoney } from '@/lib/property-utils';

export const metadata = { title: 'Sale timeline', robots: { index: false } };

const STAGE: Record<string, string> = { offer_accepted: 'Offer accepted', sstc: 'Sold subject to contract', progression: 'In progression', exchanged: 'Exchanged', completed: 'Completed', fell_through: 'Fell through' };
const OFFER: Record<string, string> = { new: 'New', passed_on: 'Passed to seller', countered: 'Countered', accepted: 'Accepted', rejected: 'Refused', withdrawn: 'Withdrawn' };
const VIEW: Record<string, string> = { requested: 'requested', booked: 'booked', cancelled: 'cancelled', completed: 'attended', no_show: 'did not attend' };
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dayTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

type Ev = { at: string; title: string; detail?: string; future?: boolean };

export default async function SaleTimelinePage({ params }: { params: { id: string } }) {
  const { supabase, user, agencyId } = await agentPage();
  const [{ data: p }, { data: sp }, { data: enq }, { data: views }, { data: offers }] = await Promise.all([
    supabase.from('properties').select('id, address_line_1, town, postcode, price, status, listing_type, created_at').eq('id', params.id).eq('agency_id', agencyId).maybeSingle(),
    supabase.from('sales_progress').select('*').eq('property_id', params.id).eq('agency_id', agencyId).maybeSingle(),
    supabase.from('enquiries').select('id, name, kind, status, created_at, responded_at').eq('property_id', params.id).eq('agency_id', agencyId).order('created_at').limit(100),
    supabase.from('viewings').select('id, visitor_name, starts_at, status').eq('property_id', params.id).eq('agency_id', agencyId).order('starts_at').limit(100),
    supabase.from('offers').select('id, name, amount, status, created_at, response_deadline').eq('property_id', params.id).eq('agency_id', agencyId).order('created_at').limit(100),
  ]);
  if (!p) notFound();
  const now = Date.now();
  const ev: Ev[] = [];
  for (const e of (enq || []) as any[]) {
    ev.push({ at: e.created_at, title: e.kind === 'valuation' ? 'Valuation enquiry received' : 'Enquiry received', detail: e.name || undefined });
    if (e.responded_at) ev.push({ at: e.responded_at, title: 'Enquiry replied to', detail: e.name || undefined });
  }
  for (const v of (views || []) as any[]) ev.push({ at: v.starts_at, title: `Viewing ${VIEW[v.status] || v.status}`, detail: v.visitor_name || undefined, future: new Date(v.starts_at).getTime() > now && v.status !== 'cancelled' });
  for (const o of (offers || []) as any[]) {
    ev.push({ at: o.created_at, title: `Offer received: ${formatMoney(o.amount)}`, detail: `${o.name || 'Buyer'} · now ${OFFER[o.status] || o.status}` });
    if (o.response_deadline && new Date(o.response_deadline).getTime() > now && ['new', 'passed_on', 'countered'].includes(o.status)) ev.push({ at: o.response_deadline, title: 'Reply due on this offer', detail: o.name || undefined, future: true });
  }
  if (sp) {
    ev.push({ at: (sp as any).created_at, title: 'Sale tracked in Sales progression' });
    if ((sp as any).stage_changed_at && (sp as any).stage_changed_at !== (sp as any).created_at) ev.push({ at: (sp as any).stage_changed_at, title: `Stage: ${STAGE[(sp as any).stage] || (sp as any).stage}` });
    if ((sp as any).target_exchange) ev.push({ at: (sp as any).target_exchange, title: 'Target exchange date', future: new Date((sp as any).target_exchange).getTime() > now });
  }
  ev.sort((a, b) => a.at.localeCompare(b.at));
  const checks = sp ? [['Mortgage offer', (sp as any).mortgage_offer], ['Survey', (sp as any).survey_done], ['Searches', (sp as any).searches_done], ['Enquiries answered', (sp as any).enquiries_answered]] as [string, boolean][] : [];
  const kv = (k: string, v: string | null | undefined) => v ? <div className="flex justify-between gap-4 border-t border-slate-100 py-2.5 text-sm first:border-t-0"><span className="text-slate-500">{k}</span><span className="text-right font-semibold text-slate-900">{v}</span></div> : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <Link href="/dashboard/progression" className="text-sm text-slate-500 hover:text-slate-900">← Sales progression</Link>
        <h1 className="ag-display mt-2 text-3xl font-semibold text-slate-900">{addressOf(p)}</h1>
        <p className="mb-6 text-sm text-slate-500">{[(p as any).price ? formatMoney((p as any).price) : null, (sp as any)?.buyer_name ? `Buyer: ${(sp as any).buyer_name}` : null].filter(Boolean).join(' · ')}</p>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="rounded-[3px] border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">Timeline</h2>
            <p className="mb-4 text-sm text-slate-500">Built from the enquiries, viewings and offers already recorded for this home. Nothing is sent to anyone from this page.</p>
            {ev.length === 0 ? <p className="text-sm text-slate-600">Nothing recorded for this home yet.</p> : (
              <ol className="relative ml-2 border-l-2 border-slate-200 pl-6">
                {ev.map((e, i) => (
                  <li key={i} className="relative pb-5 last:pb-0">
                    <span className={`absolute -left-[33px] top-1 h-3.5 w-3.5 rounded-full border-2 ${e.future ? 'border-slate-300 bg-white' : 'border-[#124E50] bg-[#124E50]'}`} />
                    <div className="flex flex-wrap justify-between gap-x-4"><b className={`text-sm ${e.future ? 'text-slate-500' : 'text-slate-900'}`}>{e.title}</b><span className="text-xs text-slate-500">{e.title.startsWith('Target') ? day(e.at) : dayTime(e.at)}{e.future ? ' (upcoming)' : ''}</span></div>
                    {e.detail && <p className="text-sm text-slate-600">{e.detail}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
          <aside className="space-y-6">
            <section className="rounded-[3px] border border-slate-200 bg-white p-5">
              <h2 className="mb-2 text-lg font-semibold text-slate-900">This sale</h2>
              {kv('Asking price', (p as any).price ? formatMoney((p as any).price) : null)}
              {kv('Agreed price', (sp as any)?.agreed_price ? formatMoney((sp as any).agreed_price) : null)}
              {kv('Listing status', String((p as any).status || '').replace('_', ' '))}
              {kv('Stage', sp ? STAGE[(sp as any).stage] || (sp as any).stage : null)}
              {kv("Buyer's solicitor", (sp as any)?.buyer_solicitor)}
              {kv("Seller's solicitor", (sp as any)?.seller_solicitor)}
              {kv('Chain', (sp as any)?.chain_note)}
              {!sp && <p className="text-sm text-slate-600">This home is not being tracked yet. <Link href="/dashboard/progression" className="font-semibold text-teal-700 hover:underline">Track it in Sales progression</Link>.</p>}
            </section>
            {sp && <section className="rounded-[3px] border border-slate-200 bg-white p-5">
              <h2 className="mb-2 text-lg font-semibold text-slate-900">Checks</h2>
              <ul className="text-sm">{checks.map(([l, ok]) => <li key={l} className="flex justify-between border-t border-slate-100 py-2 first:border-t-0"><span className="text-slate-600">{l}</span><span className={ok ? 'font-semibold text-slate-900' : 'text-slate-400'}>{ok ? 'Done' : 'Not yet'}</span></li>)}</ul>
              <p className="mt-3 text-sm"><Link href="/dashboard/progression" className="font-semibold text-teal-700 hover:underline">Edit in Sales progression</Link></p>
            </section>}
          </aside>
        </div>
      </main>
    </div>
  );
}
