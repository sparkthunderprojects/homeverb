export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/layout/admin-nav';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
  Link2Off,
  Rss,
  Building2,
} from 'lucide-react';

const connectionStatusConfig = {
  pending: { label: 'Not Connected', icon: Loader2, color: 'text-slate-600', bg: 'bg-[#f4f6f8]' },
  connected: { label: 'Connected', icon: CheckCircle2, color: 'text-emerald-700', bg: 'bg-emerald-100' },
  error: { label: 'Error', icon: AlertCircle, color: 'text-red-700', bg: 'bg-red-100' },
  disconnected: { label: 'Disconnected', icon: Link2Off, color: 'text-slate-600', bg: 'bg-[#f4f6f8]' },
} as const;

export default async function AdminFeedsPage() {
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

  // Get all feeds with agency info
  const { data: feeds } = await supabase
    .from('blm_feeds')
    .select(`
      id,
      name,
      feed_type,
      is_active,
      connection_status,
      connection_url,
      last_connection_attempt_at,
      last_import_at,
      last_import_status,
      last_import_message,
      last_property_count,
      created_at,
      agents:agency_id (name, slug),
      blm_feed_logs (
        id,
        status,
        properties_processed,
        properties_created,
        properties_updated,
        properties_withdrawn,
        created_at
      )
    `)
    .order('created_at', { ascending: false });

  const allFeeds = feeds || [];

  // Summary stats
  const connected = allFeeds.filter((f) => f.connection_status === 'connected').length;
  const pending = allFeeds.filter((f) => f.connection_status === 'pending').length;
  const errors = allFeeds.filter((f) => f.connection_status === 'error').length;
  const disconnected = allFeeds.filter((f) => f.connection_status === 'disconnected').length;

  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <AdminNav userEmail={user.email || ''} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Feed Monitoring</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor all BLM feed connections across the platform
          </p>
        </div>

        {/* Summary stats */}
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-[3px] border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span className="text-xs font-medium uppercase">Connected</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-600">{connected}</p>
          </div>
          <div className="rounded-[3px] border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Loader2 className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-medium uppercase">Pending</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-600">{pending}</p>
          </div>
          <div className="rounded-[3px] border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <span className="text-xs font-medium uppercase">Errors</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-red-600">{errors}</p>
          </div>
          <div className="rounded-[3px] border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Rss className="h-4 w-4" />
              <span className="text-xs font-medium uppercase">Total Feeds</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{allFeeds.length}</p>
          </div>
        </div>

        {/* Feeds table */}
        <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">All Agency Feeds</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Connection status and import history for every agency feed
            </p>
          </div>

          {allFeeds.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Rss className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-medium text-slate-900">No feeds configured</p>
              <p className="mt-1 text-sm text-slate-500">
                No agencies have set up a BLM feed yet
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium">Agency</th>
                    <th className="px-5 py-3 text-left font-medium">Feed Name</th>
                    <th className="px-5 py-3 text-left font-medium">Connection</th>
                    <th className="px-5 py-3 text-left font-medium">Last Import</th>
                    <th className="px-5 py-3 text-left font-medium">Properties</th>
                    <th className="px-5 py-3 text-left font-medium">Status</th>
                    <th className="px-5 py-3 text-left font-medium">Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allFeeds.map((f) => {
                    const status = f.connection_status as keyof typeof connectionStatusConfig;
                    const statusConfig = connectionStatusConfig[status] || connectionStatusConfig.pending;
                    const StatusIcon = statusConfig.icon;
                    const hasError = f.last_import_status === 'error' || f.connection_status === 'error';
                    const logs = (f.blm_feed_logs || []).sort(
                      (a: { created_at: string }, b: { created_at: string }) =>
                        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                    );
                    const lastLog = logs[0];

                    return (
                      <tr key={f.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-slate-400" />
                          <p className="font-medium text-slate-900">
                            {(f.agents as { name: string }[])?.[0]?.name || 'Unknown'}
                          </p>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-slate-600">{f.name}</td>
                        <td className="px-5 py-3">
                          <span className={`inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-xs font-medium ${statusConfig.bg} ${statusConfig.color}`}>
                            <StatusIcon className="h-3 w-3" />
                            {statusConfig.label}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500">
                          {f.last_import_at
                            ? new Date(f.last_import_at).toLocaleString('en-GB')
                            : 'Never'}
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {f.last_property_count || 0}
                        </td>
                        <td className="px-5 py-3">
                          {f.last_import_status ? (
                            <span className={`inline-flex items-center rounded-[3px] px-2 py-0.5 text-xs font-medium ${
                              f.last_import_status === 'success' ? 'bg-emerald-100 text-emerald-700' :
                              f.last_import_status === 'error' ? 'bg-red-100 text-red-700' :
                              'bg-amber-100 text-amber-700'
                            }`}>
                              {f.last_import_status}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {hasError && f.last_import_message ? (
                            <div className="max-w-xs">
                              <p className="truncate text-xs text-red-600" title={f.last_import_message}>
                                {f.last_import_message}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">No errors</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detailed error cards */}
        {allFeeds.filter((f) => f.connection_status === 'error' || f.last_import_status === 'error' || f.last_import_status === 'partial').length > 0 && (
          <div className="mt-6">
            <h2 className="mb-3 text-base font-semibold text-slate-900">Feed Errors Requiring Attention</h2>
            <div className="space-y-3">
              {allFeeds
                .filter((f) => f.connection_status === 'error' || f.last_import_status === 'error' || f.last_import_status === 'partial')
                .map((f) => (
                  <div key={f.id} className="rounded-[3px] border border-red-200 bg-red-50 p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                      <div className="flex-1">
                        <p className="font-medium text-red-900">
                          {(f.agents as { name: string }[])?.[0]?.name || 'Unknown'} — {f.name}
                        </p>
                        <p className="mt-1 text-sm text-red-700">
                          {f.last_import_message || 'Feed connection error'}
                        </p>
                        <p className="mt-1 text-xs text-red-500">
                          Last attempt: {f.last_connection_attempt_at || f.last_import_at
                            ? new Date(f.last_connection_attempt_at || f.last_import_at).toLocaleString('en-GB')
                            : 'Unknown'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
