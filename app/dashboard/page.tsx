export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { formatMoney } from '@/lib/property-utils';
import { missingFields, STAGES } from '@/lib/completeness';
import { PerfChart } from '@/components/dashboard/perf-chart';
import { PriceLine } from '@/components/dashboard/price-line';
import { GetStarted } from '@/components/dashboard/get-started';
import { FeedAlerts } from '@/components/dashboard/feed-alerts';
import { SITE_URL } from '@/lib/site';
import { TodayHeader } from '@/components/dashboard/today-header';

const hoursAgo = (iso: string) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3_600_000));

export default async function DashboardOverview() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const [{ data: agent }, { data: props }, { data: statRows }, { data: enq }, { data: profiles }, { data: st }, { data: qs }, { data: daily }, { data: vws }, { data: sig }, { count: newVals }, { count: reqViews }, { count: newOffers }, { count: tasksDue }, { count: lettingsSoon }] = await Promise.all([
    supabase.from('agents').select('id, name, slug, status, tagline, about, cover_url, logo_url').eq('id', au.agent_id).maybeSingle(),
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
    supabase.from('viewings').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).eq('status', 'requested'),
    supabase.from('offers').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).eq('status', 'new'),
    supabase.from('agent_tasks').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).is('done_at', null).not('due_date', 'is', null).lte('due_date', new Date().toISOString().slice(0, 10)),
    supabase.from('lettings_compliance').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).is('done_at', null).lte('due_on', new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10)),
  ]);

  // The agency's private feed address (created for them if it does not exist yet)
  const feedCols = 'id, upload_token, last_import_at, last_import_status';
  let { data: feedRow } = await supabase.from('blm_feeds').select(feedCols).eq('agency_id', au.agent_id).order('created_at').limit(1).maybeSingle();
  if (!feedRow) {
    await supabase.rpc('ensure_my_feed');
    ({ data: feedRow } = await supabase.from('blm_feeds').select(feedCols).eq('agency_id', au.agent_id).order('created_at').limit(1).maybeSingle());
  }

  const { data: lastAttempt } = feedRow ? await supabase.from('feed_attempts').select('created_at, status, error').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(1).maybeSingle() : { data: null };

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
  const nextViewings = (vws as any[]) || [];
  const profileGaps = [!agent?.logo_url && 'a logo', !agent?.cover_url && 'a cover photo', !(agent?.about && String(agent.about).length >= 80) && 'an about text', !agent?.tagline && 'a tagline'].filter(Boolean) as string[];
  const oldest = waiting[0];
  const when = (iso: string) => {
    const d = new Date(iso);
    const day = d.toDateString() === new Date().toDateString() ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });
    return { day, time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) };
  };
  const nv = nextViewings[0];
  const needs: { n: number; text: string; href: string }[] = [
    { n: waiting.length, text: waiting.length === 1 ? 'enquiry waiting for a reply' : 'enquiries waiting for a reply', href: '/dashboard/enquiries' },
    { n: reqViews || 0, text: 'viewing requests to confirm', href: '/dashboard/viewings' },
    { n: newOffers || 0, text: 'new offers to respond to', href: '/dashboard/offers' },
    { n: newVals || 0, text: 'valuation requests to answer', href: '/dashboard/valuations' },
    { n: tasksDue || 0, text: 'tasks due today or overdue', href: '/dashboard/tasks' },
    { n: lettingsSoon || 0, text: 'lettings dates due within 14 days', href: '/dashboard/lettings' },
  ].filter((x) => x.n > 0);
  const heading = 'ag-display text-xl font-semibold text-slate-900';
  const figures: [React.ReactNode, string][] = [
    [live.length, 'live listings'],
    [sum('views_30d').toLocaleString(), 'views in 30 days'],
    [sum('enquiries_30d'), 'enquiries in 30 days'],
    [s?.median_hours != null ? `${s.median_hours} h` : '—', 'typical reply time'],
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1280px] px-5 py-10 sm:px-8 lg:px-10">
        {agent?.status && agent.status !== 'approved' && (
          <p className="mb-6 border-l-2 py-1 pl-3 text-sm text-slate-700" style={{ borderColor: 'var(--ag-alert)' }}>Your agency is awaiting approval, so your listings are not public yet.</p>
        )}

        <FeedAlerts lastImportAt={feedRow?.last_import_at ?? null} attempt={(lastAttempt as any) ?? null} />
        {(agent?.status !== 'approved' || !feedRow?.last_import_at || live.length === 0 || profileGaps.length > 0) && (
          <GetStarted
            approved={agent?.status === 'approved'}
            feedUrl={feedRow?.upload_token ? `${SITE_URL}/api/feed/${feedRow.upload_token}` : null}
            imported={Boolean(feedRow?.last_import_at)}
            listingCount={live.length}
            profileGaps={profileGaps}
          />
        )}

        <TodayHeader agencyName={agent?.name || ''} waiting={waiting.length} answered7={enquiries.filter((e) => new Date(e.created_at).getTime() >= Date.now() - 7 * 86_400_000 && e.responded_at).length} total7={enquiries.filter((e) => new Date(e.created_at).getTime() >= Date.now() - 7 * 86_400_000).length} oldestHours={oldest ? hoursAgo(oldest.created_at) : null} nv={nv ? { day: when(nv.starts_at).day, time: when(nv.starts_at).time, who: nv.visitor_name, where: labelById.get(nv.property_id) || '' } : null} offers={newOffers || 0} valuations={newVals || 0} tasks={tasksDue || 0} viewingRequests={reqViews || 0}
          spark={dailyPts.map((d) => d.enquiries)}
          needs={needs.filter((x) => x.href !== '/dashboard/enquiries')}
          waitingList={waiting.slice(0, 3).map((e) => ({ id: e.id, name: e.name, where: labelById.get(e.property_id) || 'a listing', hours: hoursAgo(e.created_at) }))}
          timeline={nextViewings.map((v: any) => ({ id: v.id, time: when(v.starts_at).time, day: when(v.starts_at).day, title: `Viewing · ${labelById.get(v.property_id) || v.visitor_name}`, who: v.visitor_name }))} />

        <div className="hv-classic-head">
        <h1 className="ag-display max-w-3xl text-[34px] font-semibold leading-[1.1] text-slate-900 sm:text-5xl">
          {waiting.length === 0
            ? 'Every enquiry has had a reply.'
            : <>{waiting.length} {waiting.length === 1 ? 'enquiry is' : 'enquiries are'} waiting for a reply. <span className={hoursAgo(oldest.created_at) >= 24 ? 'ag-alert' : ''}>The oldest has waited {hoursAgo(oldest.created_at)} {hoursAgo(oldest.created_at) === 1 ? 'hour' : 'hours'}.</span></>}
        </h1>
        <p className="mt-3 text-base text-slate-600">
          {nv ? <>Next viewing: {when(nv.starts_at).day} at {when(nv.starts_at).time}, {nv.visitor_name}{labelById.get(nv.property_id) ? ` at ${labelById.get(nv.property_id)}` : ''}.</> : <>No viewings booked. <Link href="/dashboard/viewings" className="ag-action underline underline-offset-4">Book one</Link>.</>}
          {(newVals || 0) > 0 && <> {newVals} new valuation {newVals === 1 ? 'request' : 'requests'} to answer.</>}
        </p>
        </div>

        {needs.length > 0 && (
          <section className="hv-classic-head mt-8" aria-label="Needs you today">
            <h2 className="mb-1 ag-display text-xl font-semibold text-slate-900">Needs you today</h2>
            <ul>{needs.map((x) => (
              <li key={x.href} className="border-t ag-rule"><Link href={x.href} className="flex items-baseline justify-between py-2.5 text-sm hover:bg-slate-100"><span><span className="mr-2 font-semibold text-slate-900">{x.n}</span><span className="text-slate-700">{x.text}</span></span><span className="ag-action text-xs underline underline-offset-4">Open</span></Link></li>
            ))}</ul>
          </section>
        )}

        <dl className="mt-8 grid grid-cols-2 border-y ag-rule lg:grid-cols-4">
          {figures.map(([v, l], i) => (
            <div key={l} className={`flex flex-col-reverse justify-end px-0 py-4 lg:px-6 ${i > 0 ? 'lg:border-l ag-rule' : 'lg:pl-0'} ${i % 2 === 1 ? 'border-l ag-rule pl-5 lg:pl-6' : ''}`}>
              <dt className="text-sm text-slate-500">{l}</dt>
              <dd className="ag-display text-4xl font-semibold text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-12">
            <section>
              <div className="flex items-baseline justify-between border-b pb-2 ag-rule">
                <h2 className={heading}>Waiting for a reply</h2>
                <Link href="/dashboard/enquiries" className="ag-action text-sm underline underline-offset-4">Open the inbox</Link>
              </div>
              {waiting.length === 0 ? <p className="py-4 text-sm text-slate-500">Nothing waiting.</p> : (
                <ul className="divide-y divide-slate-100">
                  {waiting.slice(0, 6).map((e) => (
                    <li key={e.id} className="grid grid-cols-[1fr_auto] items-baseline gap-4 py-3">
                      <div className="min-w-0"><p className="truncate font-medium text-slate-900">{e.name}</p><p className="truncate text-sm text-slate-500">{labelById.get(e.property_id) || 'a listing'}</p></div>
                      <p className={`text-right text-sm font-semibold ${hoursAgo(e.created_at) >= 24 ? 'ag-alert' : 'text-slate-600'}`}>{hoursAgo(e.created_at)} h</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <PerfChart initial={dailyPts} />

            <section>
              <div className="flex items-baseline justify-between border-b pb-2 ag-rule">
                <h2 className={heading}>Enquiry pipeline</h2>
                <Link href="/dashboard/enquiries" className="ag-action text-sm underline underline-offset-4">Move enquiries on</Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5">
                {board0.map((c, i) => (
                  <div key={c.key} className={`py-4 pr-3 ${i > 0 ? 'md:border-l md:pl-4 ag-rule' : ''}`}>
                    <p className="text-sm text-slate-500">{c.label}</p>
                    <p className="ag-display mb-3 text-3xl font-semibold text-slate-900">{enquiries.filter((e) => (e.status || 'new') === c.key).length}</p>
                    <ul className="space-y-2 text-sm">
                      {c.items.map((e) => (
                        <li key={e.id} className="truncate"><Link href="/dashboard/enquiries" className="text-slate-800 hover:underline">{e.name}</Link></li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-baseline justify-between border-b pb-2 ag-rule">
                <h2 className={heading}>Listings by interest</h2>
                <Link href="/dashboard/listings" className="ag-action text-sm underline underline-offset-4">Manage all listings</Link>
              </div>
              {top.length === 0 ? <p className="py-4 text-sm text-slate-500">Nothing live yet. <Link href="/dashboard/listings/new" className="ag-action underline underline-offset-4">Add your first listing</Link>.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead><tr className="border-b text-slate-500 ag-rule"><th className="py-2 font-normal">Property</th><th className="py-2 text-right font-normal">Price</th><th className="py-2 text-right font-normal">Views</th><th className="py-2 text-right font-normal">Saves</th><th className="py-2 text-right font-normal">Enquiries</th><th className="py-2 pl-4 font-normal">Status</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {top.map((p) => {
                        const x = stats.get(p.id) || {};
                        return (
                          <tr key={p.id}>
                            <td className="py-3 pr-3"><Link href={`/dashboard/listings/${p.id}/edit`} className="font-medium text-slate-900 hover:underline">{label(p)}</Link></td>
                            <td className="py-3 text-right text-slate-700">{p.price ? formatMoney(Number(p.price)) : '—'}</td>
                            <td className="py-3 text-right text-slate-700">{Number(x.views_30d || 0)}</td>
                            <td className="py-3 text-right text-slate-700">{Number(x.saves_30d || 0)}</td>
                            <td className="py-3 text-right text-slate-700">{Number(x.enquiries_30d || 0)}</td>
                            <td className="py-3 pl-4 text-slate-700">{p.status === 'under_offer' ? 'Under offer' : 'Available'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              <div className="border-b pb-2 ag-rule"><h2 className={heading}>What buyers asked</h2></div>
              <p className="mt-2 text-sm text-slate-500">Questions marked &ldquo;not in listing&rdquo; had no answer in the listing. Add the detail and you save yourself the enquiry.</p>
              {(qs || []).length === 0 ? <p className="py-3 text-sm text-slate-500">No questions yet.</p> : (
                <ul className="mt-1 divide-y divide-slate-100 text-sm">
                  {(qs as any[]).map((x) => (
                    <li key={x.id} className="flex items-baseline justify-between gap-4 py-2.5">
                      <span className="text-slate-800">&ldquo;{x.question}&rdquo; <span className="text-slate-500">on {labelById.get(x.property_id) || 'a listing'}</span></span>
                      {!x.answered && <span className="shrink-0 text-sm font-semibold ag-alert">Not in listing</span>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-10 lg:border-l lg:pl-8 ag-rule">
            <section>
              <div className="flex items-baseline justify-between border-b pb-2 ag-rule">
                <h2 className={heading}>Viewings</h2>
                <Link href="/dashboard/viewings" className="ag-action text-sm underline underline-offset-4">Diary</Link>
              </div>
              {nextViewings.length === 0 ? <p className="py-3 text-sm text-slate-500">None booked.</p> : (
                <ul className="divide-y divide-slate-100">
                  {nextViewings.map((v) => { const w = when(v.starts_at); return (
                    <li key={v.id} className="grid grid-cols-[64px_1fr] gap-3 py-3">
                      <div><p className="ag-display text-xl font-semibold leading-none text-slate-900">{w.time}</p><p className="mt-1 text-xs text-slate-500">{w.day}</p></div>
                      <div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{v.visitor_name}</p><p className="truncate text-sm text-slate-500">{labelById.get(v.property_id) || 'Viewing'}</p></div>
                    </li>
                  ); })}
                </ul>
              )}
            </section>

            <section>
              <div className="border-b pb-2 ag-rule"><h2 className={heading}>Reply speed</h2></div>
              {score == null ? <p className="py-3 text-sm text-slate-500">Shows once you have 3 enquiries in 30 days.</p> : (
                <>
                  <p className="ag-display mt-3 text-5xl font-semibold text-slate-900">{score}%</p>
                  <p className="mt-1 text-sm text-slate-600">answered within a day. {fast} of {recent.length} enquiries in the last 30 days.</p>
                </>
              )}
            </section>

            <section>
              <div className="border-b pb-2 ag-rule"><h2 className={heading}>Your asking prices</h2></div>
              {!sg ? <p className="py-3 text-sm text-slate-500">Shows once you have live sale listings with a postcode.</p> : (
                <>
                  <p className="mt-3 text-sm text-slate-600">Average in {sg.outcode}, against other agents on Homeverb.</p>
                  <p className="ag-display mt-1 text-3xl font-semibold text-slate-900">{gbp(sg.mine_avg)}</p>
                  {sg.market_n > 0 ? (
                    <>
                      <PriceLine mine={Number(sg.mine_avg)} market={Number(sg.market_avg)} />
                      <p className="text-sm text-slate-600">Others average {gbp(sg.market_avg)}. You are {Math.abs(Math.round((sg.mine_avg / sg.market_avg - 1) * 100))}% {sg.mine_avg >= sg.market_avg ? 'above' : 'below'}, on {sg.mine_n} of your listings against {sg.market_n} of theirs.</p>
                    </>
                  ) : <p className="mt-1 text-sm text-slate-500">No other agents have listings here yet.</p>}
                </>
              )}
            </section>

            <section>
              <div className="flex items-baseline justify-between border-b pb-2 ag-rule">
                <h2 className={heading}>Team</h2>
                <Link href="/dashboard/team" className="ag-action text-sm underline underline-offset-4">Manage</Link>
              </div>
              {lb.length === 0 ? <p className="py-3 text-sm text-slate-500">Enquiries are counted per person once they are assigned to a named agent.</p> : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {lb.map((x) => (
                    <li key={x.name} className="flex items-baseline justify-between gap-2 py-2.5"><span className="font-medium text-slate-900">{x.name}</span><span className="text-slate-500">{x.replied} of {x.n} replied</span></li>
                  ))}
                </ul>
              )}
            </section>

            {(incomplete.length > 0 || noNegotiator > 0 || profileGaps.length > 0) && (
              <section>
                <div className="border-b pb-2 ag-rule"><h2 className={heading}>To tidy up</h2></div>
                <ul className="divide-y divide-slate-100 text-sm">
                  {profileGaps.length > 0 && <li className="py-2.5"><p className="font-medium text-slate-900">Your public agency page</p><p className="text-slate-500">Add {profileGaps.slice(0, 3).join(', ')}. <Link href="/dashboard/profile" className="ag-action underline underline-offset-4">Complete profile</Link></p></li>}
                  {incomplete.map(({ p, miss }) => (
                    <li key={p.id} className="py-2.5">
                      <p className="truncate font-medium text-slate-900">{label(p)}</p>
                      <p className="text-slate-500">Add {miss.slice(0, 2).join(' and ')}{miss.length > 2 ? ` and ${miss.length - 2} more` : ''}. <Link href={`/dashboard/listings/${p.id}/edit`} className="ag-action underline underline-offset-4">Edit listing</Link></p>
                    </li>
                  ))}
                  {noNegotiator > 0 && <li className="py-2.5 text-slate-700">{noNegotiator} live {noNegotiator === 1 ? 'listing has' : 'listings have'} no named agent. <Link href="/dashboard/listings" className="ag-action underline underline-offset-4">Assign</Link></li>}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
