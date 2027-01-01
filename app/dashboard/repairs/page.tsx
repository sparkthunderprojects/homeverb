export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { DismissReport, LinkActions, NewRepairLink } from '@/components/dashboard/repair-links';
import { tradeForKind } from '@/lib/repairs';

export const metadata = { title: 'Tenant repair reports', robots: { index: false } };

type LinkRow = { id: string; label: string; outcode: string; token: string; created_at: string; reports: number };
type Report = { id: string; label: string; outcode: string; category: string; description: string; tenant_name: string; tenant_phone: string; access: string; status: string; job_id: string | null; created_at: string };
const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default async function RepairsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const tv = supabase.schema('traderverb');
  const [{ data: l }, { data: r }] = await Promise.all([tv.rpc('agent_repair_links'), tv.rpc('agent_repair_reports')]);
  const links = (l || []) as LinkRow[];
  const reports = (r || []) as Report[];
  const open = reports.filter((x) => x.status === 'new');
  const rest = reports.filter((x) => x.status !== 'new');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Tenant repair reports</h1>
        <p className="mt-2 mb-6 max-w-2xl text-sm leading-relaxed text-slate-600">Give each tenant a link for their home. They report a fault without an account and it arrives here. You read it and decide what to do: send it on as a job for tradespeople, or handle it yourself. Tenants never see tradespeople, and Homeverb does not assign anyone. Reports are deleted after 90 days.</p>
        <div className="grid items-start gap-5 lg:grid-cols-[380px_1fr]">
          <div className="space-y-5">
            <NewRepairLink />
            {links.length > 0 && (
              <div className="rounded-[3px] border border-slate-200 bg-white p-5">
                <h2 className="text-[15px] font-bold text-slate-900">Your links</h2>
                <ul className="mt-3 space-y-3">
                  {links.map((k) => (
                    <li key={k.id} className="text-[13px] text-slate-700">
                      <p className="font-semibold text-slate-900">{k.label}</p>
                      <p className="mt-0.5 text-slate-500">{k.reports} {k.reports === 1 ? 'report' : 'reports'} · made {day(k.created_at)}</p>
                      <div className="mt-2"><LinkActions id={k.id} url={`https://homeverb.co.uk/report/${k.token}`} /></div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">New reports ({open.length})</h2>
            {open.length === 0 && <p className="rounded-[3px] border border-slate-200 bg-white p-5 text-sm text-slate-600">No new reports. They appear here as soon as a tenant sends one.</p>}
            {open.map((x) => (
              <article key={x.id} className="rounded-[3px] border border-slate-200 bg-white p-5">
                <p className="text-[12.5px] text-slate-500">{x.label} · {x.category} · {day(x.created_at)}</p>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{x.description}</p>
                <p className="mt-2 text-[13px] text-slate-600">{x.tenant_name || 'No name given'}{x.tenant_phone ? ` · ${x.tenant_phone}` : ''}{x.access ? ` · Access: ${x.access}` : ''}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/dashboard/trade-jobs?report=${x.id}`} className="rounded-[3px] bg-[#124E50] px-3 py-2 text-[13px] font-semibold text-white hover:opacity-90">Send to tradespeople</Link>
                  <DismissReport id={x.id} />
                </div>
              </article>
            ))}
            {rest.length > 0 && (
              <>
                <h2 className="pt-2 text-lg font-bold text-slate-900">Dealt with</h2>
                {rest.map((x) => (
                  <article key={x.id} className="rounded-[3px] border border-slate-200 bg-white p-4 text-[13px] text-slate-600">
                    <p>{x.label} · {x.category} · {day(x.created_at)} · {x.status === 'sent' ? 'sent as a job' : 'dismissed'}</p>
                    <p className="mt-1 line-clamp-2 whitespace-pre-line">{x.description}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {x.job_id && <Link href={`/dashboard/trade-jobs?job=${x.job_id}`} className="font-semibold text-[#124E50] underline underline-offset-4">View the job</Link>}
                      {x.status === 'dismissed' && <DismissReport id={x.id} undo />}
                    </div>
                  </article>
                ))}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
