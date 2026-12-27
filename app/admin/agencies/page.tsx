export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AgencyApprovals } from '@/components/agents/agency-approvals';
import { AdminNav } from '@/components/layout/admin-nav';
import { FeaturedSlots } from '@/components/admin/featured-slots';
import { Building2, Phone, Mail } from 'lucide-react';

export default async function AdminAgenciesPage() {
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

  // Get all agencies with their branches and property counts
  const { data: agencies } = await supabase
    .from('agents')
    .select('id, name, slug, email, phone, branch_name, created_at, status, university_id, university_domain_match')
    .order('created_at', { ascending: false });

  const { data: branches } = await supabase
    .from('branches')
    .select('id, name, blm_branch_id, phone, email, agency_id')
    .order('name');

  const { data: properties } = await supabase
    .from('properties')
    .select('id, agency_id, status')
    .order('created_at', { ascending: false });

  const { data: feeds } = await supabase
    .from('blm_feeds')
    .select('id, name, is_active, connection_status, last_import_status, last_import_message, last_import_at, agency_id')
    .order('created_at', { ascending: false });

  const { data: slotRows } = await supabase.from('agency_featured').select('agent_id, slots');
  const slotMap = new Map((slotRows || []).map((r: any) => [r.agent_id, r.slots as number]));

  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <AdminNav userEmail={user.email || ''} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Agencies</h1>
          <p className="mt-1 text-sm text-slate-600">
            All estate agencies registered on the platform
          </p>
        </div>

        <AgencyApprovals pending={(agencies || []).filter((a: any) => a.status === 'pending')} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {(agencies || []).map((a) => {
            const agencyBranches = (branches || []).filter((b) => b.agency_id === a.id);
            const agencyProperties = (properties || []).filter((p) => p.agency_id === a.id);
            const agencyFeeds = (feeds || []).filter((f) => f.agency_id === a.id);
            const availableCount = agencyProperties.filter((p) => p.status === 'available').length;

            return (
              <div key={a.id} className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-5 py-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">{a.name}</h2>
                      <p className="mt-0.5 text-xs text-slate-500">Slug: {a.slug}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-slate-900">{agencyProperties.length}</p>
                      <p className="text-xs text-slate-500">{availableCount} available</p>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3">
                  {a.email && (
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {a.email}
                    </div>
                  )}
                  {a.phone && (
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {a.phone}
                    </div>
                  )}
                </div>

                <FeaturedSlots agentId={a.id} initial={slotMap.get(a.id) ?? 0} />

                {/* Branches */}
                {agencyBranches.length > 0 && (
                  <div className="border-t border-slate-100 px-5 py-3">
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Branches ({agencyBranches.length})
                    </h3>
                    <div className="space-y-1.5">
                      {agencyBranches.map((b) => (
                        <div key={b.id} className="flex items-center justify-between text-sm">
                          <span className="text-slate-700">{b.name}</span>
                          <span className="text-xs text-slate-400">BLM: {b.blm_branch_id || '—'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Feeds */}
                {agencyFeeds.length > 0 && (
                  <div className="border-t border-slate-100 px-5 py-3">
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Feeds ({agencyFeeds.length})
                    </h3>
                    <div className="space-y-1.5">
                      {agencyFeeds.map((f) => (
                        <div key={f.id} className="flex items-center justify-between text-sm">
                          <span className="text-slate-700">{f.name}</span>
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center rounded-[3px] px-1.5 py-0.5 text-xs font-medium ${
                              f.connection_status === 'connected' ? 'bg-emerald-100 text-emerald-700' :
                              f.connection_status === 'error' ? 'bg-red-100 text-red-700' :
                              f.connection_status === 'disconnected' ? 'bg-[#f4f6f8] text-slate-600' :
                              'bg-[#f4f6f8] text-slate-500'
                            }`}>
                              {f.connection_status === 'connected' ? 'Connected' :
                               f.connection_status === 'error' ? 'Error' :
                               f.connection_status === 'disconnected' ? 'Disconnected' :
                               'Pending'}
                            </span>
                            <span className="text-xs text-slate-400">
                              {f.last_import_at ? new Date(f.last_import_at).toLocaleDateString('en-GB') : 'Never'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {(!agencies || agencies.length === 0) && (
            <div className="col-span-2 flex flex-col items-center justify-center rounded-[3px] border border-slate-200 bg-white py-16 text-center">
              <Building2 className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-medium text-slate-900">No agencies registered</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
