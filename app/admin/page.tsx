export const runtime = 'edge';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/layout/admin-nav';
import { RefreshSiteData } from '@/components/admin/refresh-site-data';
import { Building2, Home, Rss, Users, TrendingUp, CheckCircle2 } from 'lucide-react';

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

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminNav userEmail={user.email || ''} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome, {adminUser.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Platform overview — all agencies, properties and feeds
          </p>
          <RefreshSiteData />
        </div>

        <Link
          href="/admin/settings"
          className="mb-8 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 transition hover:border-slate-400 hover:shadow-sm"
        >
          <div>
            <p className="font-semibold text-slate-900">Hero Banner Settings</p>
            <p className="mt-1 text-sm text-slate-600">Upload or change the banner shown on the homepage</p>
          </div>
          <span className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Open Settings</span>
        </Link>

        {/* Stats cards */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Users className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Agencies</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{agencies?.length || 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Building2 className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Branches</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{branches?.length || 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Home className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Properties</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{allProperties.length}</p>
            <p className="text-xs text-slate-500">{sales.length} sale · {rentals.length} rent</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <TrendingUp className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Available</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-600">{available.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Under Offer</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-600">{underOffer.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Rss className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Feeds</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{feeds?.length || 0}</p>
            <p className="text-xs text-slate-500">
              {feeds?.filter(f => f.connection_status === 'connected').length || 0} connected · {feeds?.filter(f => f.connection_status === 'pending').length || 0} pending
            </p>
          </div>
        </div>

        {/* Agencies table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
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
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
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
