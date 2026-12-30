export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AgentNav } from '@/components/layout/agent-nav';
import { StatusBadge } from '@/components/property/status-badge';
import { Building2, TrendingUp, Home, Rss } from 'lucide-react';
import { ListingsGallery } from '@/components/dashboard/listings-gallery';

export default async function DashboardListingsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/dashboard/login');

  const { data: agentUser } = await supabase
    .from('agent_users')
    .select('id, agent_id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (!agentUser) redirect('/dashboard/claim');

  // Get agent details
  const { data: agent } = await supabase
    .from('agents')
    .select('id, name, slug, status')
    .eq('id', agentUser.agent_id)
    .maybeSingle();

  // Get properties for this agency
  const { data: properties } = await supabase
    .from('properties')
    .select(`
      id,
      blm_property_id,
      reference,
      listing_type,
      status,
      price,
      display_price,
      title,
      town,
      postcode,
      bedrooms,
      bathrooms,
      property_type,
      updated_at,
      featured_until,
      last_feed_import_at,
      description,
      floor_area_sqm,
      tenure,
      new_home,
      chain_free,
      previous_price,
      reduced_at,
      branches (name),
      property_images (url, position)
    `)
    .eq('agency_id', agentUser.agent_id)
    .order('created_at', { ascending: false });

  const { data: statRows } = await supabase.rpc('agent_listing_stats');
  const stats = new Map<string, { views_30d: number; saves_30d: number; enquiries_30d: number }>(((statRows as any[]) || []).map((r) => [r.property_id, r]));

  // Get branches
  const { data: branches } = await supabase
    .from('branches')
    .select('id, name, blm_branch_id')
    .eq('agency_id', agentUser.agent_id)
    .order('name');

  // Get feeds
  const { data: feeds } = await supabase
    .from('blm_feeds')
    .select('id, name, is_active, connection_status, last_import_at, last_import_status, last_property_count')
    .eq('agency_id', agentUser.agent_id)
    .order('created_at', { ascending: false });

  // Stats
  const allProperties = properties || [];
  const available = allProperties.filter((p) => p.status === 'available');
  const underOffer = allProperties.filter((p) => p.status === 'under_offer');
  const soldOrLet = allProperties.filter((p) => p.status === 'sold' || p.status === 'let');
  const withdrawn = allProperties.filter((p) => p.status === 'withdrawn');
  const sales = allProperties.filter((p) => p.listing_type === 'sale');
  const rentals = allProperties.filter((p) => p.listing_type === 'rent');

  const extras = (
    <>
        <div className="mb-6 flex flex-wrap gap-2">
          <Link href="/dashboard/listings/new" className="rounded-[3px] bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">+ Add listing</Link>
          <Link href="/dashboard/listings/new-commercial" className="rounded-[3px] border border-[#124E50] bg-white px-4 py-2 text-sm font-semibold text-[#124E50] hover:bg-teal-50">+ Add commercial listing</Link>
          <Link href="/dashboard/listings/new-student" className="rounded-[3px] border border-[#124E50] bg-white px-4 py-2 text-sm font-semibold text-[#124E50] hover:bg-teal-50">+ Add student listing</Link>
          <Link href="/dashboard/student" className="rounded-[3px] border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700">Student lets</Link>
          <Link href="/dashboard/commercial" className="rounded-[3px] border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700">Commercial agent profile</Link>
          {agent?.slug && <Link href="/estate-agents" className="rounded-[3px] border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700">Agent directory</Link>}
        </div>

        {/* Stats cards */}
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-[3px] border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Building2 className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Total</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{allProperties.length}</p>
            <p className="text-xs text-slate-500">{sales.length} sale · {rentals.length} rent</p>
          </div>
          <div className="rounded-[3px] border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Home className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Available</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-600">{available.length}</p>
          </div>
          <div className="rounded-[3px] border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <TrendingUp className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Under Offer</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-600">{underOffer.length}</p>
          </div>
          <div className="rounded-[3px] border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Rss className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Feeds</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{feeds?.length || 0}</p>
            <p className="text-xs text-slate-500">{feeds?.filter(f => f.is_active).length || 0} active</p>
          </div>
        </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="hv-classic-head mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {agent?.name || 'Agent'} Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your property listings and BLM feeds
          </p>
        </div>

        {agent?.status === 'pending' && (
          <div className="mb-6 rounded-[3px] border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Your agency is awaiting approval</p>
            <p className="mt-0.5">You can add listings now. They go public as soon as we approve your agency. If your sign-in email is on your agency&apos;s own domain and confirmed, approval is automatic.</p>
          </div>
        )}
        <div className="hv-classic-head">{extras}</div>

        <ListingsGallery agencyName={agent?.name || ''} branchCount={(branches || []).length} extras={extras} items={allProperties.map((p: any) => {
          const imgs = [...(p.property_images || [])].sort((a: any, b: any) => a.position - b.position);
          const reduced = Boolean(p.previous_price && p.price && Number(p.previous_price) > Number(p.price)) || Boolean(p.reduced_at);
          return {
            id: p.id, title: p.title || 'Untitled', town: p.town || '', postcode: p.postcode || '', type: p.listing_type || '', beds: p.bedrooms ?? null, baths: p.bathrooms ?? null, status: p.status,
            price: p.display_price || (p.price ? `£${p.price.toLocaleString()}` : '—'), branch: (p.branches as any)?.[0]?.name || (p.branches as any)?.name || '',
            views: stats.get(p.id)?.views_30d ?? 0, saves: stats.get(p.id)?.saves_30d ?? 0, enquiries: stats.get(p.id)?.enquiries_30d ?? 0,
            updated: new Date(p.last_feed_import_at || p.updated_at).toLocaleDateString('en-GB'), featured: Boolean(p.featured_until && new Date(p.featured_until).getTime() > Date.now()),
            image: imgs[0]?.url || null, reference: p.reference || '',
            description: p.description ? String(p.description).slice(0, 320) : '', sqft: p.floor_area_sqm ? Math.round(Number(p.floor_area_sqm) * 10.764) : null,
            ptype: p.property_type || '', tenure: p.tenure || '', tag: reduced ? 'Reduced' : p.new_home ? 'New home' : p.chain_free ? 'Chain free' : '',
          };
        })} />

        {/* Properties table (classic look; the New look shows the cards above) */}
        <div className="hv-classic-table overflow-hidden rounded-[3px] border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Your Properties</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Properties imported from your BLM feed and managed by your agency
            </p>
          </div>
          {allProperties.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Building2 className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-medium text-slate-900">No properties yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Properties will appear here once your BLM feed is imported
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium">Property</th>
                    <th className="px-5 py-3 text-left font-medium">Type</th>
                    <th className="px-5 py-3 text-left font-medium">Status</th>
                    <th className="px-5 py-3 text-left font-medium">Price</th>
                    <th className="px-5 py-3 text-left font-medium">Branch</th>
                    <th className="px-5 py-3 text-left font-medium" title="Last 30 days">Views</th>
                    <th className="px-5 py-3 text-left font-medium" title="Last 30 days">Saves</th>
                    <th className="px-5 py-3 text-left font-medium" title="Last 30 days">Enquiries</th>
                    <th className="px-5 py-3 text-left font-medium">Updated</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allProperties.map((p) => {
                    const images = (p.property_images || []).sort((a: { position: number }, b: { position: number }) => a.position - b.position);
                    const primaryImage = images[0]?.url;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Link href={`/dashboard/listings/${p.id}`} className="h-10 w-10 shrink-0 overflow-hidden rounded-[3px] bg-slate-100" aria-label="View listing">
                              {primaryImage ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={primaryImage} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <Building2 className="h-4 w-4 text-slate-400" />
                                </div>
                              )}
                            </Link>
                            <div className="min-w-0">
                              <Link href={`/dashboard/listings/${p.id}`} className="block truncate font-medium text-slate-900 hover:text-teal-800 hover:underline">{p.title || 'Untitled'}{p.featured_until && new Date(p.featured_until).getTime() > Date.now() ? <span className="ml-2 text-xs font-semibold text-teal-800">Featured</span> : null}</Link>
                              <p className="truncate text-xs text-slate-500">
                                {p.town} {p.postcode}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className="capitalize text-slate-600">{p.listing_type}</span>
                          {p.bedrooms != null && (
                            <span className="ml-2 text-xs text-slate-400">{p.bedrooms} bed</span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {p.display_price || (p.price ? `£${p.price.toLocaleString()}` : '—')}
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {(p.branches as { id: string; name: string }[])?.[0]?.name || '—'}
                        </td>
                        <td className="px-5 py-3 text-slate-700">{stats.get(p.id)?.views_30d ?? 0}</td>
                        <td className="px-5 py-3 text-slate-700">{stats.get(p.id)?.saves_30d ?? 0}</td>
                        <td className="px-5 py-3 text-slate-700">{stats.get(p.id)?.enquiries_30d ?? 0}</td>
                        <td className="px-5 py-3 text-xs text-slate-500">
                          {p.last_feed_import_at
                            ? new Date(p.last_feed_import_at).toLocaleDateString('en-GB')
                            : new Date(p.updated_at).toLocaleDateString('en-GB')}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right"><Link href={`/dashboard/listings/${p.id}`} className="font-semibold text-teal-700 hover:underline">View</Link><Link href={`/dashboard/listings/${p.id}/edit`} className="ml-4 font-semibold text-teal-700 hover:underline">Edit</Link></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Branches section */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">Branches</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Your agency branches linked to BLM feed data
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {(branches || []).map((b) => (
                <div key={b.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-slate-900">{b.name}</p>
                    <p className="text-xs text-slate-500">BLM Branch ID: {b.blm_branch_id || '—'}</p>
                  </div>
                  <span className="text-xs text-slate-400">
                    {allProperties.filter((p) => (p.branches as { id: string; name: string }[])?.[0]?.name === b.name).length} properties
                  </span>
                </div>
              ))}
              {(!branches || branches.length === 0) && (
                <p className="px-5 py-8 text-center text-sm text-slate-500">No branches set up</p>
              )}
            </div>
          </div>

          {/* Feeds section */}
          <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">Property Feed</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Your BLM feed connection status
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {(feeds || []).map((f) => (
                <div key={f.id} className="px-5 py-3">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-slate-900">{f.name}</p>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                      f.connection_status === 'connected'
                        ? 'bg-emerald-100 text-emerald-800'
                        : f.connection_status === 'error'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {f.connection_status === 'connected' ? 'Connected' :
                       f.connection_status === 'error' ? 'Error' :
                       f.connection_status === 'disconnected' ? 'Disconnected' :
                       'Not Connected'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                    <span>{f.last_property_count || 0} properties</span>
                    {f.last_import_at && (
                      <span>Last import: {new Date(f.last_import_at).toLocaleDateString('en-GB')}</span>
                    )}
                    {f.last_import_status && (
                      <span className={`font-medium ${
                        f.last_import_status === 'success' ? 'text-emerald-600' :
                        f.last_import_status === 'error' ? 'text-red-600' : 'text-amber-600'
                      }`}>
                        {f.last_import_status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {(!feeds || feeds.length === 0) && (
                <p className="px-5 py-8 text-center text-sm text-slate-500">No feeds configured</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
