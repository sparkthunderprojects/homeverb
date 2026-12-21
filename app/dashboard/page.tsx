export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { formatMoney } from '@/lib/property-utils';
import { missingFields, STAGES } from '@/lib/completeness';
import { Plus, Users, Eye, MessageSquare, Home, AlertCircle } from 'lucide-react';

const hoursAgo = (iso: string) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3_600_000));

export default async function DashboardOverview() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const [{ data: agent }, { data: props }, { data: statRows }, { data: enq }, { data: profiles }, { data: st }, { data: qs }] = await Promise.all([
    supabase.from('agents').select('id, name, slug, status').eq('id', au.agent_id).maybeSingle(),
    supabase.from('properties').select('id, status, listing_type, price, address_line_1, town, postcode, floor_area_sqm, epc_rating, tenure, council_tax_band, description, lease_years, ground_rent_pa, service_charge_pa, negotiator_id, created_at, property_images(id)').eq('agency_id', au.agent_id).neq('status', 'withdrawn').order('created_at', { ascending: false }).limit(300),
    supabase.rpc('agent_listing_stats'),
    supabase.from('enquiries').select('id, name, kind, status, created_at, responded_at, property_id').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(300),
    supabase.from('agent_profiles').select('id').eq('agency_id', au.agent_id),
    supabase.rpc('agent_response_stats', { p_agent: au.agent_id }),
    supabase.from('property_questions').select('id, property_id, question, answered, created_at').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(8),
  ]);

  const listings = (props || []) as any[];
  const live = listings.filter((p) => p.status === 'available' || p.status === 'under_offer');
  const stats = new Map<string, any>(((statRows as any[]) || []).map((r) => [r.property_id, r]));
  const sum = (k: string) => live.reduce((n, p) => n + Number(stats.get(p.id)?.[k] || 0), 0);
  const label = (p: any) => [p.address_line_1, p.town].filter(Boolean).join(', ') || 'Listing';
  const labelById = new Map(listings.map((p) => [p.id, label(p)]));

  const enquiries = (enq || []) as any[];
  const waiting = enquiries.filter((e) => !e.responded_at).sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
  const stageCount = (k: string) => enquiries.filter((e) => (e.status || 'new') === k).length;

  const incomplete = live
    .map((p) => ({ p, miss: missingFields(p, (p.property_images || []).length) }))
    .filter((x) => x.miss.length)
    .sort((a, b) => b.miss.length - a.miss.length)
    .slice(0, 5);
  const noNegotiator = (profiles || []).length > 0 ? live.filter((p) => !p.negotiator_id).length : 0;
  const top = [...live].sort((a, b) => Number(stats.get(b.id)?.views_30d || 0) - Number(stats.get(a.id)?.views_30d || 0)).slice(0, 5);
  const s = Array.isArray(st) ? st[0] : st;

  const tile = (Icon: typeof Eye, l: string, v: React.ReactNode, sub?: string) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500"><Icon className="h-3.5 w-3.5" />{l}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{v}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{agent?.name || 'Your agency'}</h1>
            <p className="text-sm text-slate-500">Here is what needs you today.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link href="/dashboard/listings/new" className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-3 py-2 font-semibold text-white"><Plus className="h-4 w-4" /> Add listing</Link>
            <Link href="/dashboard/team/new" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700"><Users className="h-4 w-4" /> Add team member</Link>
          </div>
        </div>

        {agent?.status && agent.status !== 'approved' && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Your agency is awaiting approval, so your listings are not public yet.</p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tile(Home, 'Live listings', live.length)}
          {tile(Eye, 'Views, last 30 days', sum('views_30d').toLocaleString())}
          {tile(MessageSquare, 'Waiting for a reply', waiting.length, s?.median_hours != null ? `You typically reply in ${s.median_hours} h` : undefined)}
          {tile(Users, 'Enquiries, last 30 days', sum('enquiries_30d'))}
        </div>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Enquiry pipeline</h2>
            <Link href="/dashboard/enquiries" className="text-xs font-semibold text-teal-700 hover:underline">Open the inbox</Link>
          </div>
          <div className="grid grid-cols-5 gap-2 text-center">
            {STAGES.map((x) => (
              <div key={x.key} className="rounded-lg bg-slate-50 p-3">
                <p className="text-xl font-bold text-slate-900">{stageCount(x.key)}</p>
                <p className="text-[11px] font-medium text-slate-500">{x.label}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-900"><AlertCircle className="h-4 w-4 text-amber-600" /> Needs attention</h2>
            {waiting.length === 0 && incomplete.length === 0 && noNegotiator === 0 && <p className="text-sm text-slate-500">All caught up.</p>}
            <ul className="space-y-2 text-sm">
              {waiting.slice(0, 4).map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-2">
                  <span className="text-slate-700">{e.name} asked about {labelById.get(e.property_id) || 'a listing'}</span>
                  <span className={`shrink-0 text-xs font-semibold ${hoursAgo(e.created_at) >= 24 ? 'text-red-600' : 'text-slate-500'}`}>{hoursAgo(e.created_at)} h ago</span>
                </li>
              ))}
              {incomplete.map(({ p, miss }) => (
                <li key={p.id} className="flex items-center justify-between gap-2">
                  <span className="text-slate-700">{label(p)}: add {miss.slice(0, 3).join(', ')}{miss.length > 3 ? ` +${miss.length - 3}` : ''}</span>
                  <Link href={`/dashboard/listings/${p.id}/edit`} className="shrink-0 text-xs font-semibold text-teal-700 hover:underline">Fix</Link>
                </li>
              ))}
              {noNegotiator > 0 && (
                <li className="flex items-center justify-between gap-2">
                  <span className="text-slate-700">{noNegotiator} live listing{noNegotiator === 1 ? ' has' : 's have'} no named agent</span>
                  <Link href="/dashboard/listings" className="shrink-0 text-xs font-semibold text-teal-700 hover:underline">Assign</Link>
                </li>
              )}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Best performing listings (30 days)</h2>
            {top.length === 0 ? <p className="text-sm text-slate-500">Nothing live yet. <Link href="/dashboard/listings/new" className="font-semibold text-teal-700 hover:underline">Add your first listing</Link>.</p> : (
              <ul className="divide-y divide-slate-100 text-sm">
                {top.map((p) => {
                  const x = stats.get(p.id) || {};
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                      <Link href={`/dashboard/listings/${p.id}/edit`} className="min-w-0 truncate text-slate-800 hover:underline">{label(p)} <span className="text-slate-400">{p.price ? formatMoney(Number(p.price)) : ''}</span></Link>
                      <span className="shrink-0 text-xs text-slate-500">{Number(x.views_30d || 0)} views · {Number(x.saves_30d || 0)} saves · {Number(x.enquiries_30d || 0)} enq</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Questions buyers asked about your listings</h2>
          <p className="mb-3 text-xs text-slate-500">Ones we couldn&apos;t answer from the listing are marked. Adding that detail to the listing saves you the enquiry.</p>
          {(qs || []).length === 0 ? <p className="text-sm text-slate-500">None yet.</p> : (
            <ul className="divide-y divide-slate-100 text-sm">
              {(qs as any[]).map((x) => (
                <li key={x.id} className="flex items-start justify-between gap-3 py-2">
                  <span className="text-slate-700">&ldquo;{x.question}&rdquo; <span className="text-xs text-slate-400">on {labelById.get(x.property_id) || 'a listing'}</span></span>
                  {!x.answered && <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">Not in listing</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
