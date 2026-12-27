export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createPublicClient } from '@/lib/supabase/public';
import { AgentNav } from '@/components/layout/agent-nav';
import { PrintButton } from '@/components/report/print-button';
import { getSectorRaw, toSales } from '@/lib/sold-store';
import { gbp, niceDate, soldAddress } from '@/lib/sold-utils';
import { SITE_URL } from '@/lib/site';
import { milesBetween, nearestPlaces, placesInBounds, walkMinutes } from '@/lib/places';
import { pct } from '@/lib/hpi-utils';
import { lookupPostcodeWithFallback, splitPostcode } from '@/lib/postcodes';

export const metadata = { title: 'Area pack', robots: { index: false } };
async function json<T>(url: string): Promise<T | null> {
  try { const r = await fetch(url, { signal: AbortSignal.timeout(4000) }); return r.ok ? ((await r.json()) as T) : null; } catch { return null; }
}
const Sec = ({ t, children }: { t: string; children: React.ReactNode }) => <section className="break-inside-avoid border-t border-slate-300 py-4"><h2 className="mb-2 text-base font-semibold text-slate-900">{t}</h2>{children}</section>;

export default async function AreaPackPage({ searchParams }: { searchParams: { pc?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: ag } = await supabase.from('agents').select('name, logo_url').eq('id', au.agent_id).maybeSingle();

  const raw = (searchParams.pc || '').trim();
  const s = raw ? splitPostcode(raw) : null;
  const here = s ? await lookupPostcodeWithFallback(`${s.out}${s.inn}`) : null;

  let body: React.ReactNode = null;
  if (here && s) {
    const { pc, lat, lng } = here, out = s.out;
    const d1 = 1 / 69, d1l = d1 / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    const pub = createPublicClient();
    const [soldRaw, hpiRes, council, bb, stations, schoolsAll] = await Promise.all([
      getSectorRaw(s.out, s.inn[0]),
      here.laCode ? pub.from('hpi_latest').select('name, average_price, change_12m').eq('code', here.laCode).maybeSingle() : Promise.resolve({ data: null as any }),
      here.laCode ? json<Record<string, { n: string; p: string; l: string[]; b: number[] }>>(`${SITE_URL}/council-tax/index.json`) : Promise.resolve(null),
      json<Record<string, number[]>>(`${SITE_URL}/broadband/${out}.json`),
      nearestPlaces('stations', lat, lng, 3, 4),
      placesInBounds('schools', { south: lat - d1, north: lat + d1, west: lng - d1l, east: lng + d1l }),
    ]);
    const sales = (soldRaw ? toSales(soldRaw) : []).filter((x) => x.pc === pc);
    const ct = council && here.laCode ? council[here.laCode] : null;
    const hp = hpiRes.data as { name: string; average_price: number; change_12m: number | null } | null;
    const bv = bb?.[s.inn] || null;
    const nSchools = (schoolsAll as any[]).filter((p) => milesBetween(lat, lng, p.lat, p.lng) <= 1).length;
    body = (
      <div className="border border-slate-200 bg-white p-6 print:border-0 print:p-0" style={{ borderRadius: 3 }}>
        <div className="flex items-center justify-between gap-4 pb-3">
          <div><p className="text-xs text-slate-500">Area facts for</p><h1 className="text-2xl font-semibold text-slate-900">{pc}{here.laName ? `, ${here.laName}` : ''}</h1></div>
          {ag?.logo_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={ag.logo_url} alt={ag.name} className="max-h-12 max-w-[10rem] object-contain" /> : <p className="font-semibold text-slate-900">{ag?.name}</p>}
        </div>
        <p className="text-xs text-slate-500">Prepared by {ag?.name} on {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} from public data. These are facts about the area. This is not a valuation.</p>
        <Sec t="Sold prices at this postcode">
          {sales.length === 0 ? <p className="text-sm text-slate-600">No sales are recorded for {pc} in the data held.</p> : (
            <><p className="text-sm text-slate-600">{sales.length} {sales.length === 1 ? 'sale' : 'sales'} on record. The latest:</p>
              <ul className="mt-1 divide-y divide-slate-100 text-sm">{sales.slice(0, 6).map((x, i) => <li key={i} className="flex justify-between gap-3 py-1.5"><span>{soldAddress(x)}<span className="block text-xs text-slate-500">{niceDate(x.date)}</span></span><span className="font-semibold">{gbp(x.price)}</span></li>)}</ul>
              <p className="mt-1 text-xs text-slate-500">Source: HM Land Registry price paid data. A past sale price is not a current value.</p></>
          )}
        </Sec>
        {hp && <Sec t={`Average price across ${hp.name}`}><p className="text-sm text-slate-700">{gbp(hp.average_price)} for the whole council area. Over the last 12 months it changed by {pct(hp.change_12m)}. This is an area average, not a value for any one home.</p></Sec>}
        {ct && <Sec t={`Council tax in ${ct.n}`}><table className="w-full text-center text-sm"><thead className="text-xs text-slate-500"><tr>{ct.l.map((b) => <th key={b} className="py-1 font-medium">Band {b}</th>)}</tr></thead><tbody><tr>{ct.b.map((v, i) => <td key={i} className="py-1 font-semibold">£{Math.round(v).toLocaleString('en-GB')}</td>)}</tr></tbody></table><p className="mt-1 text-xs text-slate-500">Yearly charge, {ct.p.replace('-', '/')}. A home&apos;s own band should be checked with the council.</p></Sec>}
        {bv && <Sec t="Broadband"><p className="text-sm text-slate-700">Share of premises at this postcode that can get superfast (30 Mbit/s+): {bv[0] ?? 0}%, ultrafast (300 Mbit/s+): {bv[1] ?? 0}%, gigabit: {bv[2] ?? 0}%. Ofcom snapshot, September 2022. An individual home can differ.</p></Sec>}
        {stations.length > 0 && <Sec t="Stations"><ul className="text-sm text-slate-700">{stations.map(({ place, miles }) => <li key={place.name} className="flex justify-between"><span>{place.name}</span><span>{miles.toFixed(1)} miles, about {walkMinutes(miles)} min walk</span></li>)}</ul></Sec>}
        <Sec t="Schools"><p className="text-sm text-slate-700">{nSchools} {nSchools === 1 ? 'school' : 'schools'} within a mile. Being near a school does not mean a place there; admissions rules apply.</p></Sec>
        <p className="mt-2 border-t border-slate-300 pt-3 text-xs text-slate-500">Sources: HM Land Registry, ONS Postcode Directory, council tax charges from local authorities, Ofcom, NaPTAN, school records. Homeverb does not give advice or estimates of value.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="print:hidden">
          <h1 className="ag-display text-4xl font-semibold text-slate-900">Area pack</h1>
          <p className="mt-1 text-sm text-slate-600">A facts page for the area around a postcode, with your agency name on it. Take it to a valuation meeting or send it to a seller. It has sold prices, council tax, broadband, stations and schools, and never a value figure.</p>
          <form className="mt-4 flex gap-2"><input name="pc" defaultValue={raw} placeholder="Postcode, for example LS6 1AB" className="w-64 border border-slate-300 px-3 py-2 text-sm" style={{ borderRadius: 3 }} /><button className="bg-[#124E50] px-4 py-2 text-sm font-semibold text-white" style={{ borderRadius: 3 }}>Make pack</button>{body && <PrintButton />}</form>
          {raw && !here && <p className="mt-3 text-sm text-red-700">We could not find that postcode.</p>}
        </div>
        <div className="mt-6">{body}</div>
      </main>
    </div>
  );
}
