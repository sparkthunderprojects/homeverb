export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { TraderCard, type TraderRow } from '@/components/dashboard/trader-card';
import { TRADE_LIST, parseArea, tradeLabel } from '@/lib/trade-list';

export const metadata = { title: 'Find a tradesperson', robots: { index: false } };

const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#124E50] focus:ring-2 focus:ring-[#124E50]/20';

export default async function TradespeoplePage({ searchParams }: { searchParams: { trade?: string; area?: string; insured?: string; regulars?: string; soon?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const trade = TRADE_LIST.some(([s]) => s === searchParams.trade) ? searchParams.trade! : '';
  const areaText = (searchParams.area || '').slice(0, 80);
  const { outcode, town } = parseArea(areaText);
  const insured = searchParams.insured === '1';
  const regulars = searchParams.regulars === '1';
  const soon = searchParams.soon === '1';
  const { data, error } = await supabase.schema('traderverb').rpc('agent_search_traders', { p_trade: trade || null, p_outcode: outcode || null, p_town: town || null, p_insured: insured, p_regulars: regulars, p_soon: soon });
  const rows = (data || []) as TraderRow[];
  const searched = Boolean(trade || areaText || insured || regulars || soon);
  const what = [trade ? tradeLabel(trade).toLowerCase() : 'tradespeople', areaText ? `covering ${outcode || town}` : ''].filter(Boolean).join(' ');

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Find a tradesperson</h1>
        <p className="mt-2 mb-6 max-w-2xl text-sm leading-relaxed text-slate-600">Tradespeople who have joined Traderverb and chosen the Contractor profile. Search by trade and area, then contact them directly for repairs, maintenance and building work on the homes you manage. Or <a className="font-semibold text-[#124E50] underline underline-offset-4" href="/dashboard/trade-jobs">post a job</a> and let them apply.</p>

        <form method="get" className="grid gap-3 rounded-[3px] border border-slate-200 bg-white p-4 sm:grid-cols-[1.2fr_1.2fr_auto_auto_auto_auto] sm:items-end">
          <label className="block text-[12.5px] font-semibold text-slate-700">Trade
            <select name="trade" defaultValue={trade} className={`${field} mt-1.5 font-normal`}>
              <option value="">Any trade</option>
              {TRADE_LIST.map(([s, n]) => <option key={s} value={s}>{n}</option>)}
            </select>
          </label>
          <label className="block text-[12.5px] font-semibold text-slate-700">Postcode or town
            <input name="area" defaultValue={areaText} placeholder="LS6, or Leeds" maxLength={80} className={`${field} mt-1.5 font-normal`} />
          </label>
          <label className="flex items-center gap-2 pb-2.5 text-[13.5px] text-slate-700"><input type="checkbox" name="insured" value="1" defaultChecked={insured} className="h-4 w-4 accent-[#124E50]" />Insurance checked</label>
          <label className="flex items-center gap-2 pb-2.5 text-[13.5px] text-slate-700"><input type="checkbox" name="soon" value="1" defaultChecked={soon} className="h-4 w-4 accent-[#124E50]" />Can start this week</label>
          <label className="flex items-center gap-2 pb-2.5 text-[13.5px] text-slate-700"><input type="checkbox" name="regulars" value="1" defaultChecked={regulars} className="h-4 w-4 accent-[#124E50]" />Our regulars only</label>
          <button className="rounded-[3px] bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90">Search</button>
        </form>

        {error ? (
          <p className="mt-6 rounded-[3px] border border-red-200 bg-red-50 p-4 text-sm text-red-700">The list could not be loaded just now. Try again in a minute.</p>
        ) : (
          <>
            <div className="mt-5 mb-3 flex flex-wrap justify-between gap-2 text-[13.5px] text-slate-600">
              <span><b className="text-slate-900">{rows.length === 100 ? '100 or more' : rows.length} {rows.length === 1 ? 'tradesperson' : 'tradespeople'}</b>{searched ? ` match ${what}` : ' on the list'}, listed A to Z</span>
              <span>Homeverb does not rank or recommend them</span>
            </div>
            {rows.length === 0 ? (
              <p className="rounded-[3px] border border-slate-200 bg-white p-5 text-sm text-slate-600">{searched ? 'Nobody on the list matches that search yet. Try a wider area or a different trade.' : 'Nobody is on the list yet. Tradespeople appear here once they have joined Traderverb and chosen the Contractor profile.'}</p>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-2">{rows.map((t) => <TraderCard key={t.slug} t={t} />)}</div>
            )}
          </>
        )}
        <p className="mt-5 max-w-3xl text-xs leading-relaxed text-slate-500">Checks are those done by Traderverb; ask to see insurance and qualifications yourself before you instruct anyone. You contact tradespeople directly: Homeverb does not pass on or assign jobs, and does not check the work they do.</p>
      </main>
    </div>
  );
}
