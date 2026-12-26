export const runtime = 'edge';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/layout/admin-nav';

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  console.log('[admin page] user check:', { hasUser: !!user, userId: user?.id, userEmail: user?.email });

  if (!user) {
    console.log('[admin page] redirecting: no user');
    redirect('/admin/login');
  }

  const { data: adminUser } = await supabase
    .from('platform_admins')
    .select('id, name')
    .eq('id', user.id)
    .maybeSingle();

  console.log('[admin page] adminUser check:', { hasAdminUser: !!adminUser, adminUserId: adminUser?.id, adminUserName: adminUser?.name });

  if (!adminUser) {
    console.log('[admin page] redirecting: not an admin user');
    redirect('/admin/login');
  }

  // Get all agencies
  const { data: agencies } = await supabase
    .from('agents')
    .select('id, name, slug, email, created_at')
    .order('created_at', { ascending: false });

  // Get all properties
  const { data: properties } = await supabase
    .from('properties')
    .select('id, status, listing_type, agency_id, town, created_at')
    .order('created_at', { ascending: false });

  // Get all feeds
  const { data: feeds } = await supabase
    .from('blm_feeds')
    .select('id, name, is_active, connection_status, last_import_at, last_import_status, last_import_message, agency_id')
    .order('created_at', { ascending: false });

  // Get branches
  const { data: branches } = await supabase
    .from('branches')
    .select('id, name, agency_id')
    .order('name');

  const allProperties = properties || [];
  const available = allProperties.filter((p) => p.status === 'available');
  const underOffer = allProperties.filter((p) => p.status === 'under_offer');
  const soldOrLet = allProperties.filter((p) => p.status === 'sold' || p.status === 'let');
  const withdrawn = allProperties.filter((p) => p.status === 'withdrawn');
  const sales = allProperties.filter((p) => p.listing_type === 'sale');
  const rentals = allProperties.filter((p) => p.listing_type === 'rent');

  const { data: att } = await supabase.rpc('admin_attention');
  const a: Record<string, any> = (att as any) || {};
  const hour = Number(new Date().toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/London' }));
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const needs: { text: string; sub: string; href: string; cta: string }[] = [];
  if (a.agencies > 0) needs.push({ text: `${a.agencies} ${a.agencies === 1 ? 'agency' : 'agencies'} waiting for approval`, sub: 'New sign-ups stay private until you approve them', href: '/admin/agencies', cta: 'Review' });
  if (a.agency_claims > 0) needs.push({ text: `${a.agency_claims} agency ${a.agency_claims === 1 ? 'claim' : 'claims'} waiting`, sub: 'Someone says they run a listed branch', href: '/admin/agencies', cta: 'Review' });
  if (a.brokers > 0) needs.push({ text: `${a.brokers} ${a.brokers === 1 ? 'broker' : 'brokers'} waiting for approval`, sub: 'Check the FCA register before approving', href: '/admin/brokers', cta: 'Review' });
  if (a.conveyancers > 0) needs.push({ text: `${a.conveyancers} conveyancer ${a.conveyancers === 1 ? 'application or claim' : 'applications or claims'}`, sub: 'Compare the email with the firm website', href: '/admin/conveyancers', cta: 'Review' });
  if (a.schools > 0) needs.push({ text: `${a.schools} school ${a.schools === 1 ? 'claim' : 'claims'} waiting`, sub: 'Approve before the school can add content', href: '/admin/schools', cta: 'Review' });
  if (a.support > 0) needs.push({ text: `${a.support} support ${a.support === 1 ? 'question' : 'questions'} without a reply`, sub: 'Write a reply or draft one with AI', href: '/admin/support', cta: 'Open' });
  if (a.places_ready > 0) needs.push({ text: `${a.places_ready} place ${a.places_ready === 1 ? 'profile' : 'profiles'} ready to read`, sub: 'Nothing goes public until you approve it', href: '/admin/places', cta: 'Read' });
  const week = Number(a.enquiries_7d) || 0, prev = Number(a.enquiries_prev_7d) || 0;
  const series: number[] = Array.isArray(a.enquiries_14d) ? a.enquiries_14d : [];
  const max = Math.max(1, ...series);
  const card = 'rounded-[3px] border border-slate-200 bg-white p-4';
  const onOff = (v: string) => (v === 'off' ? ['Off', 'text-slate-500'] : v === 'me' ? ['Preview', 'text-amber-700'] : ['On', 'text-teal-800']);
  const autos: [string, string, string][] = [
    ['Sold prices loader', a.sold_total ? `${a.sold_done} of ${a.sold_total} files` : 'Not set up', 'text-teal-800'],
    ['Place profile writer', `Daily, ${a.places_live || 0} live, ${a.places_queued || 0} queued`, 'text-teal-800'],
    ['Concierge', onOff(String(a.concierge || 'off'))[0], onOff(String(a.concierge || 'off'))[1]],
    ['Outreach emails', onOff(String(a.outreach || 'off'))[0], onOff(String(a.outreach || 'off'))[1]],
    ['Support assistant', onOff(String(a.support_ai || 'off'))[0], onOff(String(a.support_ai || 'off'))[1]],
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminNav userEmail={user.email || ''} />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{greeting}, {adminUser.name}</h1>
          <p className="mt-1 text-sm text-slate-600">{needs.length === 0 ? 'Nothing is waiting for you. Everything else is running.' : `${needs.length} ${needs.length === 1 ? 'thing is' : 'things are'} waiting for you.`}</p>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className={card}><p className="text-xs text-slate-500">Live listings</p><p className="mt-1 text-2xl font-bold text-slate-900">{available.length.toLocaleString('en-GB')}</p><p className="text-xs text-slate-500">{underOffer.length} under offer, {sales.length} sale and {rentals.length} rent in total</p></div>
          <div className={card}><p className="text-xs text-slate-500">Agencies on Homeverb</p><p className="mt-1 text-2xl font-bold text-slate-900">{agencies?.length || 0}</p><p className="text-xs text-slate-500">{branches?.length || 0} branches</p></div>
          <div className={card}><p className="text-xs text-slate-500">Enquiries, last 7 days</p><p className="mt-1 text-2xl font-bold text-slate-900">{week}</p><p className="text-xs text-slate-500">{prev} in the 7 days before</p></div>
          <div className={card}><p className="text-xs text-slate-500">Property feeds</p><p className="mt-1 text-2xl font-bold text-slate-900">{feeds?.length || 0}</p><p className="text-xs text-slate-500">{feeds?.filter((f) => f.connection_status === 'connected').length || 0} connected, {feeds?.filter((f) => f.connection_status === 'pending').length || 0} pending</p></div>
        </div>

        <div className="mb-6 grid gap-3 lg:grid-cols-5">
          <div className={`${card} lg:col-span-3`}>
            <h2 className="mb-1 text-sm font-semibold text-slate-900">Needs you</h2>
            {needs.length === 0 && <p className="py-4 text-sm text-slate-500">Nothing is waiting. New sign-ups, claims and questions will appear here.</p>}
            {needs.map((n) => (
              <div key={n.text} className="flex items-center justify-between gap-3 border-t border-slate-100 py-2.5 first-of-type:border-t-0">
                <div><p className="text-sm font-semibold text-slate-900">{n.text}</p><p className="text-xs text-slate-500">{n.sub}</p></div>
                <Link href={n.href} className="shrink-0 rounded-[3px] border border-teal-800 px-3 py-1 text-xs font-semibold text-teal-900 hover:bg-teal-50">{n.cta}</Link>
              </div>
            ))}
          </div>
          <div className={`${card} lg:col-span-2`}>
            <h2 className="mb-2 text-sm font-semibold text-slate-900">Enquiries, last 14 days</h2>
            {week + prev === 0 && series.every((x) => x === 0) ? (
              <p className="py-3 text-sm text-slate-500">No enquiries in the last 14 days.</p>
            ) : (
              <div className="flex h-20 items-end gap-1">{series.map((x, i) => <div key={i} title={String(x)} className="flex-1 rounded-t-[2px] bg-teal-800" style={{ height: `${Math.max(4, (x / max) * 100)}%` }} />)}</div>
            )}
            <h2 className="mb-1 mt-4 text-sm font-semibold text-slate-900">Running automatically</h2>
            {autos.map(([l, v, c]) => (
              <div key={l} className="flex items-center justify-between border-t border-slate-100 py-1.5 text-sm first-of-type:border-t-0"><span className="text-slate-800">{l}</span><span className={`text-xs font-medium ${c}`}>{v}</span></div>
            ))}
          </div>
        </div>

        {/* Agencies table */}
        <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Estate Agencies</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              All registered agencies on the platform
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 text-left font-medium">Agency</th>
                  <th className="px-5 py-3 text-left font-medium">Branches</th>
                  <th className="px-5 py-3 text-left font-medium">Properties</th>
                  <th className="px-5 py-3 text-left font-medium">Feeds</th>
                  <th className="px-5 py-3 text-left font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(agencies || []).map((a) => {
                  const agencyBranches = (branches || []).filter((b) => b.agency_id === a.id);
                  const agencyProperties = allProperties.filter((p) => p.agency_id === a.id);
                  const agencyFeeds = (feeds || []).filter((f) => f.agency_id === a.id);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">{a.name}</p>
                        <p className="text-xs text-slate-500">{a.email || a.slug}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{agencyBranches.length}</td>
                      <td className="px-5 py-3 text-slate-600">{agencyProperties.length}</td>
                      <td className="px-5 py-3">
                        {agencyFeeds.length > 0 ? (
                          <div className="flex items-center gap-2">
                            <span className="text-slate-600">{agencyFeeds.length}</span>
                            <span className={`h-2 w-2 rounded-full ${
                              agencyFeeds.some((f) => f.connection_status === 'connected') ? 'bg-emerald-500' :
                              agencyFeeds.some((f) => f.connection_status === 'error') ? 'bg-red-500' :
                              'bg-slate-300'
                            }`} />
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {new Date(a.created_at).toLocaleDateString('en-GB')}
                      </td>
                    </tr>
                  );
                })}
                {(!agencies || agencies.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-500">
                      No agencies registered
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent properties */}
        <div className="mt-6 overflow-hidden rounded-[3px] border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Properties</h2>
            <p className="mt-0.5 text-sm text-slate-500">Latest properties across all agencies</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 text-left font-medium">Town</th>
                  <th className="px-5 py-3 text-left font-medium">Type</th>
                  <th className="px-5 py-3 text-left font-medium">Status</th>
                  <th className="px-5 py-3 text-left font-medium">Added</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allProperties.slice(0, 10).map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-medium text-slate-900">{p.town || '—'}</td>
                    <td className="px-5 py-3">
                      <span className="capitalize text-slate-600">{p.listing_type}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        p.status === 'available' ? 'bg-emerald-100 text-emerald-800' :
                        p.status === 'under_offer' ? 'bg-amber-100 text-amber-800' :
                        p.status === 'sold' || p.status === 'let' ? 'bg-slate-200 text-slate-700' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {p.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {new Date(p.created_at).toLocaleDateString('en-GB')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
