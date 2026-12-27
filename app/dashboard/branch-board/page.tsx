export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { BranchBoardSwitch } from '@/components/dashboard/branch-board-switch';

export const metadata = { title: 'Branch comparison', robots: { index: false } };
type Row = { branch: string; enquiries: number; answered: number; median_hours: number | null };

export default async function BranchBoardPage({ searchParams }: { searchParams: { days?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const days = [7, 30, 90].includes(Number(searchParams.days)) ? Number(searchParams.days) : 30;
  const { data } = await supabase.rpc('agent_branch_board', { p_days: days });
  const b = (data || {}) as { allowed?: boolean; enabled?: boolean; rows?: Row[] };
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Branch comparison</h1>
        {!b.allowed ? <p className="mt-3 text-sm text-slate-600">Only the owner or a manager of the agency can see this page.</p> : (
          <>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">Your branches side by side on enquiries and reply times. It is private to the people who run your agency. Nothing here is shown to the public, to buyers or to other agencies.</p>
            <div className="mt-4 flex items-center gap-3 border border-slate-200 bg-white p-4 text-sm" style={{ borderRadius: 3 }}>
              <span className="flex-1 text-slate-700">{b.enabled ? 'This comparison is on.' : 'This comparison is off. Switch it on if you want to see how your branches compare.'}</span>
              <BranchBoardSwitch on={!!b.enabled} />
            </div>
            {b.enabled && (
              <>
                <div className="mt-4 flex gap-2 text-sm">{[7, 30, 90].map((d) => <a key={d} href={`?days=${d}`} className={`border px-3 py-1.5 ${d === days ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-700'}`} style={{ borderRadius: 3 }}>Last {d} days</a>)}</div>
                {(b.rows || []).length === 0 ? <p className="mt-4 text-sm text-slate-500">No enquiries in this period.</p> : (
                  <table className="mt-4 w-full bg-white text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="p-3 font-medium">Branch</th><th className="p-3 font-medium">Enquiries</th><th className="p-3 font-medium">Answered</th><th className="p-3 font-medium">Typical reply</th></tr></thead>
                    <tbody>{(b.rows || []).map((r) => (
                      <tr key={r.branch} className="border-t border-slate-100"><td className="p-3 font-medium text-slate-900">{r.branch}</td><td className="p-3">{r.enquiries}</td><td className="p-3">{r.enquiries ? Math.round((r.answered / r.enquiries) * 100) : 0}%</td><td className="p-3">{r.median_hours != null ? `${r.median_hours} hours` : '-'}</td></tr>))}
                    </tbody>
                  </table>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
