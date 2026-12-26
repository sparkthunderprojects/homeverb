export const runtime = 'edge';
import { AgentNav } from '@/components/layout/agent-nav';
import { agentPage } from '@/lib/agent-page';

export const metadata = { title: 'Buyer demand', robots: { index: false } };

const compact = (v: unknown) => String(v ?? '').replace(/\s+/g, '').toUpperCase();
const outcodeOf = (pc: string) => compact(pc).slice(0, -3);
const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\d?[A-Z]{0,2}$/;

const BUY_BANDS: [string, number, number][] = [['Up to £150k', 0, 150000], ['£150k to £250k', 150000, 250000], ['£250k to £400k', 250000, 400000], ['£400k to £600k', 400000, 600000], ['Over £600k', 600000, Infinity]];
const RENT_BANDS: [string, number, number][] = [['Up to £800', 0, 800], ['£800 to £1,200', 800, 1200], ['£1,200 to £1,800', 1200, 1800], ['Over £1,800', 1800, Infinity]];

function bandIndex(bands: [string, number, number][], v: number) {
  return bands.findIndex(([, lo, hi]) => v > lo && v <= hi) >= 0 ? bands.findIndex(([, lo, hi]) => v > lo && v <= hi) : v === 0 ? 0 : -1;
}

export default async function DemandPage() {
  const { supabase, user, agencyId } = await agentPage();
  const [{ data: searches }, { data: mine }, { data: agency }, { data: stats }] = await Promise.all([
    supabase.rpc('alert_match_params'),
    supabase.from('properties').select('listing_type, price, town, postcode, bedrooms, status').eq('agency_id', agencyId).in('status', ['available', 'under_offer']).limit(1000),
    supabase.from('agents').select('city, postcode, areas').eq('id', agencyId).maybeSingle(),
    supabase.rpc('agent_listing_stats'),
  ]);

  const listings = (mine || []) as { listing_type: string; price: number | null; town: string | null; postcode: string | null; bedrooms: number | null }[];
  const districts = new Set<string>();
  const towns = new Set<string>();
  for (const p of listings) { if (p.postcode) districts.add(outcodeOf(p.postcode)); if (p.town) towns.add(p.town.trim().toLowerCase()); }
  const a = agency as { city: string | null; postcode: string | null; areas: string[] | null } | null;
  if (a?.postcode) districts.add(outcodeOf(a.postcode));
  if (a?.city) towns.add(a.city.trim().toLowerCase());
  for (const x of a?.areas || []) { const t = x.trim(); if (t) { if (POSTCODE.test(compact(t))) districts.add(compact(t)); else towns.add(t.toLowerCase()); } }

  type S = { lt: 'sale' | 'rent'; area: string; max: number; beds: number };
  const inPatch: S[] = [];
  for (const row of (searches || []) as { params: string }[]) {
    const q = new URLSearchParams(row.params || '');
    const lt = q.get('listing_type') === 'rent' ? 'rent' : q.get('listing_type') === 'sale' ? 'sale' : null;
    const loc = (q.get('location') || '').trim();
    if (!lt || !loc) continue;
    const code = compact(loc);
    let area: string | null = null;
    if (POSTCODE.test(code)) {
      for (const d of Array.from(districts)) if (code.startsWith(d)) { area = d; break; }
    } else if (towns.has(loc.toLowerCase())) area = loc.toLowerCase().replace(/^./, (c) => c.toUpperCase());
    if (!area) continue;
    inPatch.push({ lt, area, max: Number(q.get('max_price')) || 0, beds: Number(q.get('bedrooms')) || 0 });
  }

  const count = (lt: 'sale' | 'rent') => inPatch.filter((s) => s.lt === lt).length;
  const areaRows = Array.from(new Set(inPatch.map((s) => s.area))).map((area) => {
    const key = area.toLowerCase();
    const has = (p: typeof listings[number], lt: string) => p.listing_type === lt && ((p.postcode && outcodeOf(p.postcode) === area) || (p.town || '').trim().toLowerCase() === key);
    return {
      area,
      buy: inPatch.filter((s) => s.area === area && s.lt === 'sale').length, rent: inPatch.filter((s) => s.area === area && s.lt === 'rent').length,
      mineSale: listings.filter((p) => has(p, 'sale')).length, mineRent: listings.filter((p) => has(p, 'rent')).length,
    };
  }).sort((x, y) => y.buy + y.rent - (x.buy + x.rent));

  const bandRows = (lt: 'sale' | 'rent', bands: [string, number, number][]) => bands.map(([label], i) => ({
    label,
    wanted: inPatch.filter((s) => s.lt === lt && s.max > 0 && bandIndex(bands, s.max) === i).length,
    mine: listings.filter((p) => p.listing_type === lt && p.price != null && bandIndex(bands, Number(p.price)) === i).length,
  }));
  const noMax = (lt: 'sale' | 'rent') => inPatch.filter((s) => s.lt === lt && !s.max).length;

  const st = (stats || []) as { views_30d: number; saves_30d: number; enquiries_30d: number }[];
  const sum = (k: 'views_30d' | 'saves_30d' | 'enquiries_30d') => st.reduce((n, r) => n + (r[k] || 0), 0);

  const th = 'px-3 py-2 text-left text-xs font-semibold text-slate-600';
  const Table = ({ title, rows, none }: { title: string; rows: { label: string; wanted: number; mine: number }[]; none: number }) => (
    <section className="rounded-[3px] border border-slate-200 bg-white p-4">
      <h2 className="mb-2 text-base font-semibold text-slate-900">{title}</h2>
      <table className="w-full text-sm"><thead><tr><th className={th}>Top price people are searching up to</th><th className={`${th} text-right`}>Searches</th><th className={`${th} text-right`}>Your live listings</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{rows.map((r) => (<tr key={r.label}><td className="px-3 py-2">{r.label}</td><td className="px-3 py-2 text-right tabular-nums">{r.wanted}</td><td className="px-3 py-2 text-right tabular-nums">{r.mine}</td></tr>))}</tbody></table>
      {none > 0 && <p className="mt-2 text-xs text-slate-500">{none} more {none === 1 ? 'search has' : 'searches have'} no top price.</p>}
    </section>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Buyer demand</h1>
        <p className="mb-5 text-sm text-slate-600">What people on Homeverb have set alerts for in the places you list in. Counts only, with no names or contact details. Only your agency sees this page; it is never shown publicly or to other agencies.</p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[['Alerts to buy', count('sale')], ['Alerts to rent', count('rent')], ['Your views, 30 days', sum('views_30d')], ['Your enquiries, 30 days', sum('enquiries_30d')]].map(([l, n]) => (
            <div key={l as string} className="rounded-[3px] border border-slate-200 bg-white p-4"><p className="text-2xl font-bold tabular-nums text-slate-900">{n as number}</p><p className="text-sm text-slate-600">{l as string}</p></div>
          ))}
        </div>

        {listings.length === 0 && !a?.areas?.length ? (
          <p className="mt-6 rounded-[3px] border border-slate-200 bg-white p-6 text-sm text-slate-600">Your patch comes from where your live listings are and the areas on your agency profile. Add a listing or fill in your areas to see demand here.</p>
        ) : inPatch.length === 0 ? (
          <p className="mt-6 rounded-[3px] border border-slate-200 bg-white p-6 text-sm text-slate-600">Nobody has set an alert for your areas yet. This page fills in as people save searches.</p>
        ) : (
          <div className="mt-6 space-y-5">
            <section className="rounded-[3px] border border-slate-200 bg-white p-4">
              <h2 className="mb-2 text-base font-semibold text-slate-900">By area</h2>
              <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><thead><tr><th className={th}>Area</th><th className={`${th} text-right`}>Alerts to buy</th><th className={`${th} text-right`}>Alerts to rent</th><th className={`${th} text-right`}>Your sale listings</th><th className={`${th} text-right`}>Your rental listings</th></tr></thead>
                <tbody className="divide-y divide-slate-100">{areaRows.map((r) => (<tr key={r.area}><td className="px-3 py-2 font-medium">{r.area}</td><td className="px-3 py-2 text-right tabular-nums">{r.buy}</td><td className="px-3 py-2 text-right tabular-nums">{r.rent}</td><td className="px-3 py-2 text-right tabular-nums">{r.mineSale}</td><td className="px-3 py-2 text-right tabular-nums">{r.mineRent}</td></tr>))}</tbody></table></div>
            </section>
            <div className="grid gap-5 md:grid-cols-2">
              <Table title="To buy, by price" rows={bandRows('sale', BUY_BANDS)} none={noMax('sale')} />
              <Table title="To rent, by monthly rent" rows={bandRows('rent', RENT_BANDS)} none={noMax('rent')} />
            </div>
          </div>
        )}
        <p className="mt-5 text-xs leading-relaxed text-slate-500">An alert is a saved search by someone who asked for emails when homes match. One person can save several, so these are searches, not people. Your areas are the postcode districts and towns of your live listings plus the areas in your agency profile. Searches by distance or by drawn area are not included, so counts are a floor. Saved searches across Homeverb are counted, whichever agency&apos;s homes they would match.</p>
      </main>
    </div>
  );
}
