export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { formatMoney } from '@/lib/property-utils';
import { missingFields, STAGES } from '@/lib/completeness';
import { Plus, Users, Eye, MessageSquare, Home, AlertCircle, CalendarCheck, Calculator } from 'lucide-react';
import { PerfChart } from '@/components/dashboard/perf-chart';
import { ResponseRing } from '@/components/dashboard/response-ring';

const hoursAgo = (iso: string) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3_600_000));

export default async function DashboardOverview() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const [{ data: agent }, { data: props }, { data: statRows }, { data: enq }, { data: profiles }, { data: st }, { data: qs }, { data: daily }, { data: vws }, { data: sig }, { count: newVals }] = await Promise.all([
    supabase.from('agents').select('id, name, slug, status').eq('id', au.agent_id).maybeSingle(),
    supabase.from('properties').select('id, status, listing_type, price, address_line_1, town, postcode, floor_area_sqm, epc_rating, tenure, council_tax_band, description, lease_years, ground_rent_pa, service_charge_pa, negotiator_id, created_at, property_images(id)').eq('agency_id', au.agent_id).neq('status', 'withdrawn').order('created_at', { ascending: false }).limit(300),
    supabase.rpc('agent_listing_stats'),
    supabase.from('enquiries').select('id, name, kind, status, created_at, responded_at, property_id, profile_id').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(300),
    supabase.from('agent_profiles').select('id, full_name').eq('agency_id', au.agent_id),
    supabase.rpc('agent_response_stats', { p_agent: au.agent_id }),
    supabase.from('property_questions').select('id, property_id, question, answered, created_at').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(8),
    supabase.rpc('agent_daily_stats', { p_days: 30 }),
    supabase.from('viewings').select('id, visitor_name, starts_at, status, property_id').eq('agency_id', au.agent_id).eq('status', 'booked').gte('starts_at', new Date(Date.now() - 3_600_000).toISOString()).order('starts_at').limit(5),
    supabase.rpc('agent_pricing_signal'),
    supabase.from('valuation_requests').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).eq('status', 'new'),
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

  const dailyPts = ((daily as any[]) || []).map((r) => ({ day: String(r.day), views: Number(r.views), enquiries: Number(r.enquiries) }));
  const since30 = Date.now() - 30 * 86_400_000;
  const recent = enquiries.filter((e) => new Date(e.created_at).getTime() >= since30);
  const fast = recent.filter((e) => e.responded_at && new Date(e.responded_at).getTime() - new Date(e.created_at).getTime() <= 86_400_000).length;
  const score = recent.length >= 3 ? Math.round((fast / recent.length) * 100) : null;
  const board = STAGES.map((x) => ({ ...x, items: enquiries.filter((e) => (e.status || 'new') === x.key) }));
  const board0 = board.map((c) => ({ ...c, items: c.items.slice(0, 4) }));
  const lb = ((profiles as any[]) || []).map((pf) => {
    const mine = enquiries.filter((e) => e.profile_id === pf.id);
    return { name: pf.full_name as string, n: mine.length, replied: mine.filter((e) => e.responded_at).length };
  }).filter((x) => x.n > 0).sort((a, b) => b.replied - a.replied).slice(0, 4);
  const sg = ((sig as any[]) || [])[0];
  const gbp = (n: number) => formatMoney(Number(n));
  const firstName = (user.email || '').split('@')[0].split(/[._-]/)[0];
  const hour = Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/London' }));
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const nextViewings = (vws as any[]) || [];

  const tile = (Icon: typeof Eye, l: string, v: React.ReactNode, sub?: string) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"><Icon className="h-3.5 w-3.5 text-[#B8944E]" />{l}</p>
      <p className="mt-2 font-serif text-3xl font-semibold text-slate-900">{v}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
  const card = 'rounded-2xl border border-slate-200 bg-white p-5';
  const h2 = 'font-serif text-lg font-semibold text-slate-900';

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B8944E]">{agent?.name || 'Your agency'}</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900">{greet}{firstName ? `, ${firstName.charAt(0).toUpperCase()}${firstName.slice(1)}` : ''}</h1>
            <p className="text-sm text-slate-500">{waiting.length > 0 ? `${waiting.length} enquir${waiting.length === 1 ? 'y is' : 'ies are'} waiting for a reply.` : 'Everything is answered. Nicely done.'}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link href="/dashboard/listings/new" className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-3 py-2 font-semibold text-white"><Plus className="h-4 w-4" /> Add listing</Link>
            <Link href="/dashboard/team/new" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700"><Users className="h-4 w-4" /> Add team member</Link>
          </div>
        </div>

        {agent?.status && agent.status !== 'approved' && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Your agency is awaiting approval, so your listings are not public yet.</p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {tile(Home, 'Live listings', live.length)}
          {tile(Eye, 'Views, 30 days', sum('views_30d').toLocaleString())}
          {tile(Users, 'Enquiries, 30 days', sum('enquiries_30d'))}
          {tile(MessageSquare, 'Awaiting reply', waiting.length, s?.median_hours != null ? `Typical reply ${s.median_hours} h` : undefined)}
          {tile(Calculator, 'New valuations', newVals || 0)}
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-6">
            <PerfChart initial={dailyPts} />

            <section className={card}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className={h2}>Enquiry pipeline</h2>
                <Link href="/dashboard/enquiries" className="text-xs font-semibold text-teal-700 hover:underline">Open the inbox</Link>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {board0.map((c) => (
                  <div key={c.key} className="rounded-xl bg-slate-50 p-2.5">
                    <p className="mb-2 flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500"><span>{c.label}</span><span className="rounded-full bg-white px-1.5 text-slate-700">{enquiries.filter((e) => (e.status || 'new') === c.key).length}</span></p>
                    <div className="space-y-2">
                      {c.items.map((e) => (
                        <Link key={e.id} href="/dashboard/enquiries" className="block rounded-lg border border-slate-200 bg-white p-2 text-xs hover:border-[#B8944E]">
                          <span className="block truncate font-semibold text-slate-800">{e.name}</span>
                          <span className="block truncate text-slate-500">{labelById.get(e.property_id) || 'a listing'}</span>
                          <span className="text-[10.5px] text-slate-400">{hoursAgo(e.created_at)} h ago</span>
                        </Link>
                      ))}
                      {c.items.length === 0 && <p className="px-1 py-2 text-[11px] text-slate-400">Empty</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className={card}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className={h2}>Your listings</h2>
                <Link href="/dashboard/listings" className="text-xs font-semibold text-teal-700 hover:underline">Manage all</Link>
              </div>
              {top.length === 0 ? <p className="text-sm text-slate-500">Nothing live yet. <Link href="/dashboard/listings/new" className="font-semibold text-teal-700 hover:underline">Add your first listing</Link>.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead><tr className="text-[11px] uppercase tracking-wider text-slate-400"><th className="pb-2 font-semibold">Property</th><th className="pb-2 text-right font-semibold">Price</th><th className="pb-2 text-right font-semibold">Views</th><th className="pb-2 text-right font-semibold">Saves</th><th className="pb-2 text-right font-semibold">Enquiries</th><th className="pb-2 text-right font-semibold">Status</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {top.map((p) => {
                        const x = stats.get(p.id) || {};
                        return (
                          <tr key={p.id}>
                            <td className="py-2.5"><Link href={`/dashboard/listings/${p.id}/edit`} className="font-medium text-slate-800 hover:underline">{label(p)}</Link></td>
                            <td className="py-2.5 text-right text-slate-700">{p.price ? formatMoney(Number(p.price)) : '—'}</td>
                            <td className="py-2.5 text-right text-slate-700">{Number(x.views_30d || 0)}</td>
                            <td className="py-2.5 text-right text-slate-700">{Number(x.saves_30d || 0)}</td>
                            <td className="py-2.5 text-right text-slate-700">{Number(x.enquiries_30d || 0)}</td>
                            <td className="py-2.5 text-right"><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${p.status === 'under_offer' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{p.status === 'under_offer' ? 'Under offer' : 'Available'}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className={card}>
              <h2 className={h2}>Questions buyers asked about your listings</h2>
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
          </div>

          <aside className="space-y-6">
            <section className={card}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className={`${h2} flex items-center gap-2`}><CalendarCheck className="h-4 w-4 text-[#B8944E]" /> Upcoming viewings</h2>
                <Link href="/dashboard/viewings" className="text-xs font-semibold text-teal-700 hover:underline">Calendar</Link>
              </div>
              {nextViewings.length === 0 ? <p className="text-sm text-slate-500">None booked. <Link href="/dashboard/viewings" className="font-semibold text-teal-700 hover:underline">Book one</Link>.</p> : (
                <ul className="space-y-3 text-sm">
                  {nextViewings.map((v) => (
                    <li key={v.id} className="flex gap-3">
                      <span className="w-14 shrink-0 text-xs font-semibold text-[#B8944E]">{new Date(v.starts_at).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="min-w-0"><span className="block truncate font-medium text-slate-800">{v.visitor_name}</span><span className="block truncate text-xs text-slate-500">{labelById.get(v.property_id) || 'Viewing'}</span></span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={card}>
              <h2 className={`${h2} mb-3`}>Response score</h2>
              <ResponseRing score={score} label={score == null ? 'Shows once you have 3 enquiries in 30 days.' : `${fast} of ${recent.length} enquiries answered within 24 hours in the last 30 days.`} />
            </section>

            <section className={card}>
              <h2 className={`${h2} mb-1`}>Pricing signal</h2>
              {!sg ? <p className="text-sm text-slate-500">Shows once you have live sale listings with a postcode.</p> : (
                <>
                  <p className="text-xs text-slate-500">Your average asking price in {sg.outcode}, against other agents on Homeverb.</p>
                  <p className="mt-2 font-serif text-2xl font-semibold text-slate-900">{gbp(sg.mine_avg)}</p>
                  <p className="text-xs text-slate-500">{sg.mine_n} of your listing{sg.mine_n === 1 ? '' : 's'}</p>
                  {sg.market_n > 0 ? (
                    <p className="mt-2 text-sm text-slate-700">Others average <b>{gbp(sg.market_avg)}</b> ({sg.market_n} listing{sg.market_n === 1 ? '' : 's'}), so you are <b>{Math.abs(Math.round((sg.mine_avg / sg.market_avg - 1) * 100))}% {sg.mine_avg >= sg.market_avg ? 'above' : 'below'}</b>.</p>
                  ) : <p className="mt-2 text-sm text-slate-500">No other agents have listings here yet to compare with.</p>}
                </>
              )}
            </section>

            <section className={card}>
              <h2 className={`${h2} mb-3`}>Team</h2>
              {lb.length === 0 ? <p className="text-sm text-slate-500">Enquiries handled per team member will show here once enquiries are assigned to a named agent.</p> : (
                <ul className="space-y-2 text-sm">
                  {lb.map((x, i) => (
                    <li key={x.name} className="flex items-center justify-between gap-2"><span className="text-slate-700"><span className="mr-2 text-xs font-semibold text-[#B8944E]">{i + 1}</span>{x.name}</span><span className="text-xs text-slate-500">{x.replied}/{x.n} replied</span></li>
                  ))}
                </ul>
              )}
            </section>

            <section className={card}>
              <h2 className={`${h2} mb-3 flex items-center gap-2`}><AlertCircle className="h-4 w-4 text-amber-600" /> Needs attention</h2>
              {waiting.length === 0 && incomplete.length === 0 && noNegotiator === 0 && <p className="text-sm text-slate-500">All caught up.</p>}
              <ul className="space-y-2 text-sm">
                {waiting.slice(0, 4).map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-slate-700">{e.name}: {labelById.get(e.property_id) || 'a listing'}</span>
                    <span className={`shrink-0 text-xs font-semibold ${hoursAgo(e.created_at) >= 24 ? 'text-red-600' : 'text-slate-500'}`}>{hoursAgo(e.created_at)} h</span>
                  </li>
                ))}
                {incomplete.map(({ p, miss }) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-slate-700">{label(p)}: add {miss.slice(0, 2).join(', ')}{miss.length > 2 ? ` +${miss.length - 2}` : ''}</span>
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
          </aside>
        </div>
      </main>
    </div>
  );
}
