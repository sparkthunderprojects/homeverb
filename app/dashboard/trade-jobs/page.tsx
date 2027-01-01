export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { TraderCard, type TraderRow } from '@/components/dashboard/trader-card';
import { CloseJobButton, CompleteJobButton, TradeJobForm, type JobPrefill } from '@/components/dashboard/trade-job-form';
import { NEEDED, TRADE_LIST, tradeLabel } from '@/lib/trade-list';
import { tradeForKind } from '@/lib/repairs';

export const metadata = { title: 'Jobs for tradespeople', robots: { index: false } };

type Job = { id: string; title: string; trade_slug: string; outcode: string; town: string; needed: string; description: string; address: string; status: string; created_at: string; applicants: number; chosen_trader: string | null; completed_at: string | null; chosen_name: string | null; chosen_slug: string | null; invited_trader: string | null };
type Applicant = TraderRow & { trader_id: string; message: string; price_pence: number | null; applied_at: string };

const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const gbp = (p: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(p / 100);

export default async function TradeJobsPage({ searchParams }: { searchParams: { report?: string; job?: string; invite?: string; name?: string; trade?: string; area?: string; town?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const prefill: JobPrefill = uuid.test(searchParams.invite || '') ? {
    inviteId: searchParams.invite, inviteName: (searchParams.name || '').slice(0, 80),
    trade: TRADE_LIST.some(([s]) => s === searchParams.trade) ? searchParams.trade : undefined,
    area: (searchParams.area || '').slice(0, 9), town: (searchParams.town || '').slice(0, 80),
  } : {};
  const tv = supabase.schema('traderverb');
  if (uuid.test(searchParams.report || '') && !prefill.inviteId) {
    const { data: rr } = await tv.rpc('agent_repair_reports');
    const rep = ((rr || []) as { id: string; label: string; outcode: string; category: string; description: string; status: string }[]).find((x) => x.id === searchParams.report && x.status === 'new');
    if (rep) {
      const trade = tradeForKind(rep.category);
      Object.assign(prefill, { reportId: rep.id, trade, area: rep.outcode, title: rep.category === 'Something else' ? 'Repair needed' : rep.category, description: rep.description, address: rep.label });
    }
  }
  const { data: jobData, error } = await tv.rpc('agent_my_jobs');
  const jobs = (jobData || []) as Job[];
  const current = jobs.find((j) => j.id === searchParams.job) ?? jobs[0];
  const { data: propData } = jobs.length ? await tv.rpc('job_properties', { p_jobs: jobs.map((j) => j.id) }) : { data: [] };
  const props = new Map(((propData || []) as { id: string; properties: number }[]).map((r) => [r.id, r.properties]));
  const count = current ? props.get(current.id) ?? 1 : 1;
  const { data: appData } = current ? await tv.rpc('agent_job_applicants', { p_job: current.id }) : { data: [] };
  const applicants = (appData || []) as Applicant[];

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Jobs for tradespeople</h1>
        <p className="mt-2 mb-6 max-w-2xl text-sm leading-relaxed text-slate-600">Post a job and tradespeople on the Contractor profile who cover that area can apply. You see everyone who applied, choose who to contact and close the job when it is done. Homeverb does not assign jobs or rank applicants. You can also <Link className="font-semibold text-[#124E50] underline underline-offset-4" href="/dashboard/tradespeople">search the list</Link> and contact someone directly.</p>
        {error && <p className="mb-5 rounded-[3px] border border-red-200 bg-red-50 p-4 text-sm text-red-700">Your jobs could not be loaded just now. Try again in a minute.</p>}

        <div className="grid items-start gap-5 lg:grid-cols-[380px_1fr]">
          <div className="space-y-5">
            <TradeJobForm key={prefill.reportId ?? prefill.inviteId ?? 'open'} prefill={prefill} />
            {jobs.length > 0 && (
              <div>
                <h2 className="mb-2 text-[15px] font-bold text-slate-900">Your jobs</h2>
                <ul className="space-y-2.5">
                  {jobs.map((j) => (
                    <li key={j.id}>
                      <Link href={`/dashboard/trade-jobs?job=${j.id}`} className={`block rounded-[3px] bg-white px-3.5 py-3 ${current?.id === j.id ? 'border-2 border-[#124E50]' : 'border border-slate-200 hover:border-slate-300'}`}>
                        <span className="text-[14.5px] font-bold text-slate-900">{j.title}</span>
                        <span className={`ml-2 rounded-[3px] px-1.5 py-0.5 text-[11px] font-bold ${j.status === 'open' ? 'bg-emerald-50 text-emerald-800' : 'bg-orange-50 text-orange-800'}`}>{j.status === 'open' ? 'Open' : j.completed_at ? 'Completed' : 'Closed'}</span>
                        <span className="mt-1 block text-[12.5px] text-slate-500">{tradeLabel(j.trade_slug)} · {j.outcode} · {j.invited_trader ? 'sent to one tradesperson' : `${j.applicants} applied`}{j.chosen_trader ? ' · chosen' : ''}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <section className="rounded-[3px] border border-slate-200 bg-white p-5">
            {!current ? (
              <p className="text-sm text-slate-600">Jobs you post will appear here, with everyone who applied. Use the form to post your first one.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{current.title}</h2>
                    <p className="mt-1 text-[13px] text-slate-600">{tradeLabel(current.trade_slug)} · {current.outcode}{current.town ? `, ${current.town}` : ''}{count > 1 ? ` · ${count} properties` : ''} · {NEEDED[current.needed]} · posted {day(current.created_at)} · {current.applicants} applied, shown in the order they arrived</p>
                  </div>
                  {current.status === 'open' && <CloseJobButton jobId={current.id} text="Close without choosing" alt />}
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{current.description}</p>
                {current.address && <p className="mt-2 whitespace-pre-line text-[13px] text-slate-500">{count > 1 ? 'Addresses (private):\n' : 'Address (private): '}{current.address}</p>}
                {current.status === 'closed' && <p className="mt-3 text-sm font-semibold text-slate-600">This job is closed{current.chosen_trader ? `. You chose ${current.chosen_name || 'a tradesperson'}.` : ' without choosing anyone.'}{current.completed_at ? ` Completed, confirmed ${day(current.completed_at)}.` : ''}</p>}
                {current.status === 'closed' && current.chosen_trader && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {!current.completed_at && <CompleteJobButton jobId={current.id} />}
                    <Link href={`/dashboard/trade-jobs?${new URLSearchParams({ invite: current.chosen_trader, name: current.chosen_name || '', trade: current.trade_slug, area: current.outcode, town: current.town }).toString()}`} className="rounded-[3px] border border-[#124E50] px-3 py-2 text-[13px] font-semibold text-[#124E50] hover:bg-[#124E50]/5">Use them again</Link>
                  </div>
                )}

                <div className="mt-5 space-y-3.5">
                  {applicants.length === 0 && <p className="rounded-[3px] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">{current.status === 'open' ? 'Nobody has applied yet. Tradespeople who cover this area see the job and can apply.' : 'Nobody applied.'}</p>}
                  {applicants.map((a) => (
                    <TraderCard key={a.trader_id} t={a} extra={
                      <div className="mt-3 rounded-[3px] bg-slate-50 p-3 text-[13.5px] text-slate-700">
                        <p className="whitespace-pre-line">{a.message}</p>
                        <p className="mt-1.5 text-[13px] font-bold text-[#124E50]">{a.price_pence ? (count > 1 ? `Price offered: ${gbp(a.price_pence)} per property, about ${gbp(a.price_pence * count)} for all ${count}` : `Price offered: ${gbp(a.price_pence)}`) : 'No price given'}</p>
                      </div>
                    }>
                      {current.status === 'open' && <span className="ml-auto"><CloseJobButton jobId={current.id} traderId={a.trader_id} text="Mark as chosen" /></span>}
                      {current.chosen_trader === a.trader_id && <span className="ml-auto rounded-[3px] bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800">Chosen</span>}
                    </TraderCard>
                  ))}
                </div>
                <p className="mt-5 text-xs leading-relaxed text-slate-500">Prices are offered by the tradesperson and are not checked by Homeverb. Check insurance and qualifications yourself before you instruct anyone.</p>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
