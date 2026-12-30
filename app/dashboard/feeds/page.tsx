export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AgentNav } from '@/components/layout/agent-nav';
import { FeedKeyCard, SetUpFeed } from '@/components/dashboard/feed-key';
import { SITE_URL } from '@/lib/site';
import { FeedChecker } from '@/components/feeds/feed-checker';
import { FeedAlerts } from '@/components/dashboard/feed-alerts';
import { SubscriptionActions } from '@/components/dashboard/subscription-actions';
import type { BillingState } from '@/lib/agency-billing';
import Link from 'next/link';
import { explainMessage, explainAttempt } from '@/lib/feeds/explain';
import {
  Rss,
  CheckCircle2,
  AlertCircle,
  Clock,
  Link2,
  Link2Off,
  Loader2,
  Building2,
  Image as ImageIcon,
  ArrowRightCircle,
  ArrowLeftCircle,
} from 'lucide-react';

const connectionStatusConfig = {
  pending: {
    label: 'Not Connected',
    icon: Loader2,
    color: 'text-slate-500',
    bg: 'bg-slate-100',
    border: 'border-slate-200',
    description: 'Your BLM feed has not been connected yet. Properties will not import until a connection is established.',
  },
  connected: {
    label: 'Connected',
    icon: CheckCircle2,
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    description: 'Your BLM feed is connected and importing properties automatically.',
  },
  error: {
    label: 'Connection Error',
    icon: AlertCircle,
    color: 'text-red-700',
    bg: 'bg-red-50',
    border: 'border-red-200',
    description: 'There was a problem receiving your feed. Please check the error details below.',
  },
  disconnected: {
    label: 'Disconnected',
    icon: Link2Off,
    color: 'text-slate-600',
    bg: 'bg-slate-100',
    border: 'border-slate-200',
    description: 'Your BLM feed has been disconnected. Use the Help button to ask us to reconnect it.',
  },
} as const;

export default async function DashboardFeedsPage() {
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
    .select('id, name')
    .eq('id', agentUser.agent_id)
    .maybeSingle();

  // Get feeds with full connection info
  const { data: feeds } = await supabase
    .from('blm_feeds')
    .select(`
      id,
      name,
      feed_url,
      feed_type,
      is_active,
      connection_status,
      connection_url,
      connection_notes,
      upload_token,
      last_connection_attempt_at,
      last_import_at,
      last_import_status,
      last_import_message,
      last_property_count,
      created_at,
      blm_feed_logs (
        id,
        status,
        message,
        properties_processed,
        properties_created,
        properties_updated,
        properties_withdrawn,
        images_processed,
        created_at
      )
    `)
    .eq('agency_id', agentUser.agent_id)
    .order('created_at', { ascending: false });

  const { data: attempts } = await supabase
    .from('feed_attempts')
    .select('id, created_at, status, error')
    .eq('agency_id', agentUser.agent_id)
    .order('created_at', { ascending: false })
    .limit(10);

  // Get property count for this agency
  const { count: propertyCount } = await supabase
    .from('properties')
    .select('id', { count: 'exact', head: true })
    .eq('agency_id', agentUser.agent_id);

  // Subscription state. While the Admin switch is off this says uploads are allowed and nothing extra is shown.
  let billing: BillingState | null = null;
  try { const { data: bs } = await supabase.rpc('my_agency_billing'); billing = (bs as BillingState | null) || null; } catch { billing = null; }
  const locked = !!billing && billing.switch_on && !billing.allowed;

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />

      <div className="hv-feed mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 hv-classic-head">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Property Feed</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your BLM property feed connection. <a href="https://homeverb.co.uk/feed-guide" className="font-medium text-teal-700 underline">Read the feed guide</a> or ask the Help button.
          </p>
        </div>

        {locked && billing && (
          <div role="status" className="mb-6 border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-950" style={{ borderRadius: 3 }}>
            <p className="font-semibold">Feed uploads are paused until your Direct Debit is set up.</p>
            <p className="mt-1">Your first 6 months are free and nothing is taken until they end. Files sent to your feed address are refused for now, and your existing listings are not changed. Uploads are accepted as soon as the Direct Debit is set up.</p>
            <div className="mt-3"><SubscriptionActions agentId={billing.agent_id} hasCustomer={billing.has_customer} canSubscribe={billing.status !== 'past_due'} canManage={billing.can_manage} /></div>
            <p className="mt-2"><Link href="/dashboard/subscription" className="underline underline-offset-4">What it costs and how it works</Link></p>
          </div>
        )}
        {!locked && billing?.switch_on && (
          <p className="mb-4 text-sm text-slate-600"><Link href="/dashboard/subscription" className="font-medium text-teal-700 underline">Subscription</Link></p>
        )}


        {(() => {
          const f: any = (feeds || [])[0];
          const st = f ? (connectionStatusConfig[f.connection_status as keyof typeof connectionStatusConfig] || connectionStatusConfig.pending) : null;
          const bad = f && (f.last_import_status === 'error' || f.last_import_status === 'partial');
          const colour = !f ? '#8E8E93' : bad || f.connection_status === 'error' ? '#FF3B30' : f.connection_status === 'connected' ? '#34C759' : '#FF9500';
          const ago = (d: string | null) => { if (!d) return null; const h = Math.floor((Date.now() - new Date(d).getTime()) / 3_600_000); return h < 1 ? 'less than an hour ago' : h < 48 ? `${h} hour${h === 1 ? '' : 's'} ago` : `${Math.floor(h / 24)} days ago`; };
          const lastLog = f ? ((f.blm_feed_logs || []) as any[]).sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))[0] : null;
          return (
            <div className="hv-sub-hero hv-feed-hero">
              <div className="hv-eyebrow"><i style={{ background: colour }} />Property feed</div>
              <div className="hv-big-text" style={{ fontSize: '2rem' }}>{!f ? 'Not set up yet' : bad ? 'Last file had a problem' : f.connection_status === 'connected' ? 'Connected and importing' : st?.label}</div>
              <div className="hv-muted">{!f ? 'Set up your feed to get a private address for your software supplier.' : f.last_import_at ? <>Last file arrived <b>{ago(f.last_import_at)}</b>.</> : 'No file has arrived yet.'} {(propertyCount || 0) > 0 && <><b>{propertyCount}</b> homes on Homeverb.</>}</div>
              {lastLog && <div className="hv-muted">Latest import: <b>{lastLog.properties_processed}</b> processed, <b>{lastLog.properties_created}</b> new, <b>{lastLog.properties_updated}</b> updated, <b>{lastLog.properties_withdrawn}</b> withdrawn.</div>}
              <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                <a href="#feed-address" className="hv-btn-blue">Feed address</a>
                <a href="#feed-check" className="hv-btn-soft">Check your file</a>
                <a href="https://homeverb.co.uk/feed-guide" className="hv-btn-soft">Read the feed guide</a>
              </div>
            </div>
          );
        })()}

        <FeedAlerts lastImportAt={(feeds || [])[0]?.last_import_at ?? null} attempt={(attempts || [])[0] ?? null} />

        {(feeds || []).length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[3px] border border-slate-200 bg-white py-16 text-center">
            <Rss className="mb-3 h-10 w-10 text-slate-300" />
            <p className="text-sm font-medium text-slate-900">No property feed configured</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Set up your feed to get a private address. Give it to your software supplier and your listings will arrive on Homeverb automatically.
            </p>
            <SetUpFeed />
          </div>
        ) : (
          <div className="space-y-6">
            {(feeds || []).map((feed) => {
              const status = feed.connection_status as keyof typeof connectionStatusConfig;
              const statusConfig = connectionStatusConfig[status] || connectionStatusConfig.pending;
              const StatusIcon = statusConfig.icon;
              const hasErrors = feed.last_import_status === 'error' || feed.last_import_status === 'partial';
              const logs = (feed.blm_feed_logs || []).sort(
                (a: { created_at: string }, b: { created_at: string }) =>
                  new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
              );

              return (
                <div key={feed.id} className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
                  {/* Feed header with connection status */}
                  <div className={`flex items-start gap-3 border-b px-5 py-4 ${statusConfig.bg} ${statusConfig.border}`}>
                    <StatusIcon className={`mt-0.5 h-5 w-5 shrink-0 ${statusConfig.color}`} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900">{feed.name}</h2>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${statusConfig.bg} ${statusConfig.color} border ${statusConfig.border}`}>
                          {statusConfig.label}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">
                        {statusConfig.description}
                      </p>
                    </div>
                  </div>

                  {/* Feed details */}
                  <div className="grid grid-cols-1 gap-px bg-slate-100 sm:grid-cols-2">
                    <div className="bg-white px-5 py-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Feed Type</p>
                      <p className="mt-1 text-sm font-medium text-slate-900 uppercase">{feed.feed_type}</p>
                    </div>
                    <div className="bg-white px-5 py-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Properties Imported</p>
                      <p className="mt-1 text-sm font-medium text-slate-900">{propertyCount || 0} total</p>
                    </div>
                    <div className="bg-white px-5 py-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Last Connection Attempt</p>
                      <p className="mt-1 text-sm text-slate-700">
                        {feed.last_connection_attempt_at
                          ? new Date(feed.last_connection_attempt_at).toLocaleString('en-GB')
                          : 'Never'}
                      </p>
                    </div>
                    <div className="bg-white px-5 py-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Last Successful Import</p>
                      <p className="mt-1 text-sm text-slate-700">
                        {feed.last_import_at && feed.last_import_status === 'success'
                          ? new Date(feed.last_import_at).toLocaleString('en-GB')
                          : 'No successful imports yet'}
                      </p>
                    </div>
                  </div>

                  {/* Connection URL */}
                  {feed.connection_url && (
                    <div className="border-t border-slate-100 px-5 py-3">
                      <div className="flex items-center gap-2 text-sm">
                        <Link2 className="h-4 w-4 text-slate-400" />
                        <span className="text-slate-500">Feed URL:</span>
                        <span className="truncate font-mono text-xs text-slate-700">{feed.connection_url}</span>
                      </div>
                    </div>
                  )}

                  <span id="feed-address" />{feed.upload_token && <FeedKeyCard feedId={feed.id} token={feed.upload_token} siteUrl={SITE_URL} />}

                  {/* Error display */}
                  {hasErrors && feed.last_import_message && (
                    <div className="border-t border-red-100 bg-red-50 px-5 py-3">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        <div>
                          <p className="text-sm font-medium text-red-800">Feed Error</p>
                          <p className="mt-0.5 text-sm text-red-700">{feed.last_import_message}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Agent notes */}
                  {feed.connection_notes && (
                    <div className="border-t border-slate-100 px-5 py-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Notes</p>
                      <p className="mt-1 text-sm text-slate-600">{feed.connection_notes}</p>
                    </div>
                  )}

                  {/* Import history */}
                  <div className="border-t border-slate-200 px-5 py-4">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Import History
                    </h3>
                    {logs.length > 0 ? (
                      <div className="space-y-2">
                        {logs.slice(0, 10).map((log: {
                          id: string;
                          status: string;
                          message: string | null;
                          properties_processed: number;
                          properties_created: number;
                          properties_updated: number;
                          properties_withdrawn: number;
                          images_processed: number;
                          created_at: string;
                        }) => (
                          <div key={log.id} className="rounded-[3px] border border-slate-100 px-3 py-2.5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                <span className="text-sm text-slate-600">
                                  {new Date(log.created_at).toLocaleString('en-GB')}
                                </span>
                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                  log.status === 'success' ? 'bg-emerald-100 text-emerald-700' :
                                  log.status === 'error' ? 'bg-red-100 text-red-700' :
                                  'bg-amber-100 text-amber-700'
                                }`}>
                                  {log.status}
                                </span>
                              </div>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                              <span className="flex items-center gap-1">
                                <Building2 className="h-3 w-3" />
                                {log.properties_processed} processed
                              </span>
                              {log.properties_created > 0 && (
                                <span className="flex items-center gap-1 text-emerald-600">
                                  <ArrowRightCircle className="h-3 w-3" />
                                  {log.properties_created} new
                                </span>
                              )}
                              {log.properties_updated > 0 && (
                                <span className="flex items-center gap-1 text-blue-600">
                                  <ArrowLeftCircle className="h-3 w-3" />
                                  {log.properties_updated} updated
                                </span>
                              )}
                              {log.properties_withdrawn > 0 && (
                                <span className="text-red-600">{log.properties_withdrawn} withdrawn</span>
                              )}
                              {log.images_processed > 0 && (
                                <span className="flex items-center gap-1">
                                  <ImageIcon className="h-3 w-3" />
                                  {log.images_processed} images
                                </span>
                              )}
                            </div>
                            {explainMessage(log.message).length > 0 && (
                              <ul className="mt-2 space-y-1 text-xs text-slate-600">
                                {explainMessage(log.message).map((x, i) => (
                                  <li key={i}><span className="font-medium text-slate-800">{x.what}</span>{x.fix ? <span> {x.fix}</span> : null}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
                        <Clock className="h-4 w-4 text-slate-400" />
                        No imports yet — your feed has not been received
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {(attempts || []).length > 0 && (
          <div className="mt-6 rounded-[3px] border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Uploads that were rejected</h3>
            <p className="mt-1 text-sm text-slate-600">Files that reached your feed address but could not be imported. Nothing was changed on Homeverb for these.</p>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {(attempts || []).map((a: { id: string; created_at: string; status: number; error: string | null }) => {
                const x = explainAttempt(a.status, a.error);
                return (
                  <li key={a.id} className="py-2.5">
                    <p className="text-xs text-slate-500">{new Date(a.created_at).toLocaleString('en-GB')}</p>
                    <p className="text-slate-800">{x.what}{x.fix ? <span className="text-slate-600"> {x.fix}</span> : null}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="mt-6" id="feed-check"><FeedChecker /></div>

        {/* Help section */}
        <div className="mt-6 rounded-[3px] border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900">About BLM Feeds</h3>
          <p className="mt-1 text-sm text-slate-600">
            BLM (Blm Software) is the standard property data feed format used by UK estate agents. Your feed sends us your property listings automatically, including photos, prices, and status changes. We match each property by its unique BLM property ID so updates never create duplicates.
          </p>
          <p className="mt-2 text-sm text-slate-600">
            To connect, give your private feed address to your software supplier (most can send a BLM feed to a web address). Once the first file arrives, your properties appear in your dashboard automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
