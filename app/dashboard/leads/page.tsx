export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';

export const metadata = { title: 'Where enquiries come from', robots: { index: false } };
type Row = { label: string; n: number };
type Data = { total: number; by_kind: Row[]; by_where: Row[]; top_listings: { id: string; label: string; n: number }[] };

function Bars({ rows, total }: { rows: Row[]; total: number }) {
  if (!rows?.length) return <p className="text-sm text-slate-500">Nothing in this period.</p>;
  return <ul className="space-y-2">{rows.map((r) => (
    <li key={r.label} className="text-sm"><div className="flex justify-between"><span className="text-slate-800">{r.label}</span><span className="font-semibold text-slate-900">{r.n}</span></div><div className="mt-1 h-1.5 bg-slate-200"><div className="h-1.5 bg-[#124E50]" style={{ width: `${total ? Math.max(3, Math.round((r.n / total) * 100)) : 0}%` }} /></div></li>
  ))}</ul>;
}

export default async function LeadsPage({ searchParams }: { searchParams: { days?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const days = [30, 90, 365].includes(Number(searchParams.days)) ? Number(searchParams.days) : 90;
  const { data } = await supabase.rpc('agent_lead_sources', { p_days: days });
  const d = (data || { total: 0, by_kind: [], by_where: [], top_listings: [] }) as Data;
  const { data: bb } = await supabase.rpc('agent_leads_by_branch', { p_days: days });
  const bRows = ((bb as { branch: string; where: string; n: number }[]) || []);
  const branches = Array.from(new Set(bRows.map((r) => r.branch)));
  const wheres = Array.from(new Set(bRows.map((r) => r.where)));
  const cellN = (b: string, w: string) => bRows.find((r) => r.branch === b && r.where === w)?.n ?? 0;
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Where enquiries come from</h1>
        <p className="mt-1 mb-4 max-w-2xl text-sm text-slate-600">A private report on the enquiries sent to your agency through Homeverb. Only your team sees it. It is not compared with other agents and is not shown publicly.</p>
        <div className="mb-6 flex gap-2">{[30, 90, 365].map((n) => <Link key={n} href={`?days=${n}`} className={`rounded-[3px] border px-3 py-1.5 text-sm ${n === days ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>{n === 365 ? 'Last year' : `${n} days`}</Link>)}</div>
        <p className="mb-6 text-sm text-slate-700"><span className="ag-display text-4xl font-semibold text-slate-900">{d.total}</span> enquiries in this period</p>
        {d.total === 0 ? <p className="text-sm text-slate-500">No enquiries yet in this period. When buyers contact you through Homeverb this report fills in.</p> : (
          <div className="grid gap-8 md:grid-cols-2">
            <section><h2 className="mb-2 ag-display text-xl font-semibold text-slate-900">What they asked for</h2><Bars rows={d.by_kind} total={d.total} /></section>
            <section><h2 className="mb-2 ag-display text-xl font-semibold text-slate-900">Where they found you</h2><Bars rows={d.by_where} total={d.total} /></section>
            {branches.length > 1 && (
              <section className="md:col-span-2"><h2 className="mb-2 ag-display text-xl font-semibold text-slate-900">By branch</h2>
                <div className="overflow-x-auto border border-slate-200 bg-white" style={{ borderRadius: 3 }}><table className="w-full text-left text-sm">
                  <thead className="text-xs text-slate-500"><tr><th className="px-4 py-2 font-semibold">Where they found you</th>{branches.map((b) => <th key={b} className="px-4 py-2 font-semibold">{b}</th>)}<th className="px-4 py-2 font-semibold">Total</th></tr></thead>
                  <tbody>{wheres.map((w) => <tr key={w} className="border-t border-slate-100"><td className="px-4 py-2 text-slate-800">{w}</td>{branches.map((b) => <td key={b} className="px-4 py-2">{cellN(b, w)}</td>)}<td className="px-4 py-2 font-semibold">{branches.reduce((t, b) => t + cellN(b, w), 0)}</td></tr>)}</tbody>
                </table></div>
                <p className="mt-2 text-xs text-slate-500">A listing belongs to the branch it was uploaded for. Enquiries to your agency page do not belong to a branch.</p>
              </section>
            )}
            <section className="md:col-span-2"><h2 className="mb-2 ag-display text-xl font-semibold text-slate-900">Your listings with the most enquiries</h2>
              {d.top_listings?.length ? <ul>{d.top_listings.map((l) => <li key={l.id} className="flex justify-between border-t py-2 text-sm ag-rule"><Link href={`/dashboard/listings/${l.id}/edit`} className="text-teal-800 underline-offset-4 hover:underline">{l.label}</Link><span className="font-semibold">{l.n}</span></li>)}</ul> : <p className="text-sm text-slate-500">None in this period.</p>}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
