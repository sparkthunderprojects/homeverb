export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/layout/admin-nav';
import { StatusBadge } from '@/components/property/status-badge';
import { Building2 } from 'lucide-react';

export default async function AdminPropertiesPage({
  searchParams,
}: {
  searchParams: { status?: string; listing_type?: string; agency_id?: string };
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/admin/login');

  const { data: adminUser } = await supabase
    .from('platform_admins')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();

  if (!adminUser) redirect('/admin/login');

  let query = supabase
    .from('properties')
    .select(`
      id,
      blm_property_id,
      listing_type,
      status,
      price,
      display_price,
      title,
      town,
      postcode,
      bedrooms,
      property_type,
      created_at,
      updated_at,
      last_feed_import_at,
      agents:agency_id (name),
      branches (name)
    `)
    .order('created_at', { ascending: false });

  if (searchParams.status) query = query.eq('status', searchParams.status);
  if (searchParams.listing_type) query = query.eq('listing_type', searchParams.listing_type);
  if (searchParams.agency_id) query = query.eq('agency_id', searchParams.agency_id);

  const { data: properties } = await query;

  // Get agencies for filter
  const { data: agencies } = await supabase
    .from('agents')
    .select('id, name')
    .order('name');

  const allProperties = properties || [];

  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <AdminNav userEmail={user.email || ''} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">All Properties</h1>
          <p className="mt-1 text-sm text-slate-600">
            {allProperties.length} properties across all agencies
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-wrap gap-2">
          <a
            href="/admin/properties"
            className={`rounded-[3px] px-3 py-1.5 text-sm font-medium transition ${
              !searchParams.status ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            All
          </a>
          {['available', 'under_offer', 'sold', 'let', 'withdrawn'].map((s) => (
            <a
              key={s}
              href={`/admin/properties?status=${s}`}
              className={`rounded-[3px] px-3 py-1.5 text-sm font-medium transition capitalize ${
                searchParams.status === s ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              {s.replace('_', ' ')}
            </a>
          ))}
        </div>

        {/* Properties table */}
        <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
          {allProperties.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Building2 className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-medium text-slate-900">No properties found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium">Property</th>
                    <th className="px-5 py-3 text-left font-medium">Agency</th>
                    <th className="px-5 py-3 text-left font-medium">Branch</th>
                    <th className="px-5 py-3 text-left font-medium">Type</th>
                    <th className="px-5 py-3 text-left font-medium">Status</th>
                    <th className="px-5 py-3 text-left font-medium">Price</th>
                    <th className="px-5 py-3 text-left font-medium">BLM ID</th>
                    <th className="px-5 py-3 text-left font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allProperties.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">{p.title || 'Untitled'}</p>
                        <p className="text-xs text-slate-500">{p.town} {p.postcode}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{(p.agents as { name: string }[])?.[0]?.name || '—'}</td>
                      <td className="px-5 py-3 text-slate-600">{(p.branches as { name: string }[])?.[0]?.name || '—'}</td>
                      <td className="px-5 py-3">
                        <span className="capitalize text-slate-600">{p.listing_type}</span>
                        {p.bedrooms != null && <span className="ml-1 text-xs text-slate-400">{p.bedrooms}bd</span>}
                      </td>
                      <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {p.display_price || (p.price ? `£${p.price.toLocaleString()}` : '—')}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">{p.blm_property_id || '—'}</td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {p.last_feed_import_at
                          ? new Date(p.last_feed_import_at).toLocaleDateString('en-GB')
                          : new Date(p.updated_at).toLocaleDateString('en-GB')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
