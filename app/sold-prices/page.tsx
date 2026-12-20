export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Building2, History, MapPin, SearchX, TrendingUp } from 'lucide-react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SoldFilters } from '@/components/sold/sold-filters';
import { YearBars } from '@/components/sold/year-bars';
import { PROPERTY_TYPES, gbp, niceDate, pctChange, soldAddress, titleCase, type AreaSummary, type SoldRow } from '@/lib/sold-utils';

export const metadata: Metadata = {
  title: 'Sold house prices | Homeverb',
  description: 'Search what homes have sold for by postcode, street or town. See sale history, price changes and area averages.',
};

const PAGE = 20;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function SoldPricesPage({ searchParams }: { searchParams: { [k: string]: string | string[] | undefined } }) {
  const q = one(searchParams.q).slice(0, 80).trim();
  const types = one(searchParams.types).split(',').filter((t) => t in PROPERTY_TYPES);
  const min = Number(one(searchParams.min)) || null;
  const max = Number(one(searchParams.max)) || null;
  const fromY = Number(one(searchParams.from)) || null;
  const toY = Number(one(searchParams.to)) || null;
  const tenure = one(searchParams.tenure);
  const newParam = one(searchParams.new);
  const sort = one(searchParams.sort) || 'date_desc';
  const page = Math.max(1, Number(one(searchParams.page)) || 1);

  const supabase = await createSupabaseServerClient();
  const filtered = Boolean(q || types.length || min || max || fromY || toY || tenure || newParam);

  if (!filtered) {
    const [{ count }, { data: towns }] = await Promise.all([
      supabase.from('sold_transactions').select('id', { count: 'exact', head: true }),
      supabase.from('sold_town_stats').select('town,district,sales,median_price').order('sales', { ascending: false }).limit(12),
    ]);
    const hasData = (count ?? 0) > 0;
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicNav />
        <section
          aria-label="Search sold prices"
          className="relative flex min-h-[420px] items-center justify-center overflow-hidden bg-[#124E50] bg-cover bg-center px-4 py-14 text-center text-white"
          style={{ backgroundImage: "url('/home-hero.webp')" }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d3a3c]/75 via-[#0d3a3c]/70 to-[#0d3a3c]/85" aria-hidden />
          <div className="relative z-10 w-full max-w-3xl">
            <h1 className="text-4xl font-extrabold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-5xl">Sold house prices</h1>
            <p className="mx-auto mt-3 max-w-xl text-lg text-white sm:text-xl">See what homes have really sold for, street by street.</p>
            <div className="mx-auto mt-7 text-left"><SoldFilters big /></div>
          </div>
        </section>

        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          {!hasData && (
            <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              <p className="font-semibold">Sold price data is on its way.</p>
              <p className="mt-1">The search is ready, and results will appear here as soon as the sold prices are loaded.</p>
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-3">
            {([
              [History, 'Every sale at an address', 'See each time a home has sold, with the price change between sales.'],
              [TrendingUp, 'Area price trends', 'Median and average prices for a postcode, street or town, by property type and year.'],
              [Building2, 'Filter by what matters', 'Property type, price, date sold, new builds and tenure.'],
            ] as const).map(([Icon, t, d]) => (
              <div key={t} className="rounded-2xl border border-slate-200 bg-white p-6">
                <Icon className="h-7 w-7 text-teal-700" />
                <h2 className="mt-3 text-lg font-bold text-slate-900">{t}</h2>
                <p className="mt-1 text-sm text-slate-600">{d}</p>
              </div>
            ))}
          </div>

          {towns && towns.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">Popular areas</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {towns.map((t: any) => (
                  <Link key={`${t.town}-${t.district}`} href={`/sold-prices?q=${encodeURIComponent(t.town)}`} className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-400 hover:shadow-sm">
                    <MapPin className="h-4 w-4 text-teal-700" />
                    <p className="mt-1 font-semibold text-slate-900">{titleCase(t.town)}</p>
                    <p className="text-xs text-slate-500">Median {gbp(t.median_price)} · {t.sales.toLocaleString()} sales</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="mt-10 rounded-2xl bg-[#124E50] p-7 text-center text-white">
            <h2 className="text-2xl font-bold">Looking to buy?</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-teal-100">Compare what homes sold for with what&apos;s on the market now.</p>
            <Link href="/properties" className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#124E50] hover:bg-teal-50">Search homes for sale <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const args = {
    p_q: q || null,
    p_types: types.length ? types : null,
    p_min: min,
    p_max: max,
    p_from: fromY ? `${fromY}-01-01` : null,
    p_to: toY ? `${toY}-12-31` : null,
    p_new: newParam === '1' ? true : newParam === '0' ? false : null,
    p_tenure: tenure === 'freehold' || tenure === 'leasehold' ? tenure : null,
  };
  const [{ data: rowsData }, { data: summaryData }] = await Promise.all([
    supabase.rpc('search_sold', { ...args, p_sort: sort, p_limit: PAGE, p_offset: (page - 1) * PAGE }),
    supabase.rpc('sold_area_summary', args),
  ]);
  const rows = (rowsData || []) as SoldRow[];
  const summary = (summaryData || null) as AreaSummary | null;
  const total = rows[0]?.total ?? 0;
  const capped = total > 10000;
  const pages = Math.max(1, Math.ceil(Math.min(total, 10000) / PAGE));
  const href = (p: number) => {
    const u = new URLSearchParams();
    Object.entries(searchParams).forEach(([k, v]) => { const s = one(v); if (s && k !== 'page') u.set(k, s); });
    u.set('page', String(p));
    return `/sold-prices?${u.toString()}`;
  };

  // previous sale for the rows on this page, via the sold_history view
  const ids = rows.map((r) => r.transaction_id);
  const prevMap = new Map<string, number | null>();
  if (ids.length) {
    const { data: hist } = await supabase.from('sold_history').select('id,prev_price').in('id', ids);
    (hist || []).forEach((h: any) => prevMap.set(h.id, h.prev_price));
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">{q ? `Sold house prices in ${titleCase(q)}` : 'Sold house prices'}</h1>
        <p className="mb-4 text-sm text-slate-500">{capped ? 'More than 10,000' : total.toLocaleString()} sales found</p>
        <div className="mb-6"><SoldFilters /></div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div>
            {rows.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-center">
                <SearchX className="mb-3 h-12 w-12 text-slate-300" />
                <h3 className="text-lg font-medium text-slate-900">No sales found</h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500">Try a postcode such as LS25 or LS25 1AB, a street name, or a town, and loosen the filters.</p>
                <Link href="/sold-prices" className="mt-4 rounded-lg bg-[#124E50] px-4 py-2 text-sm font-medium text-white hover:opacity-90">Start again</Link>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {rows.map((r) => {
                    const change = pctChange(r.price, prevMap.get(r.transaction_id) ?? null);
                    return (
                      <li key={r.transaction_id} className="flex items-start justify-between gap-4 p-4 transition hover:bg-slate-50">
                        <div className="min-w-0">
                          <Link href={`/sold-prices/${r.address_id}`} className="block font-semibold text-slate-900 hover:text-teal-700">{soldAddress(r)}</Link>
                          <p className="text-sm text-slate-500">{r.postcode}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {[r.property_type ? PROPERTY_TYPES[r.property_type] : null, r.tenure ? titleCase(r.tenure) : null, r.new_build ? 'New build' : null].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-lg font-bold text-slate-900">{gbp(r.price)}</p>
                          <p className="text-xs text-slate-500">{niceDate(r.sold_on)}</p>
                          {change != null && (
                            <p className={`text-xs font-semibold ${change >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{change >= 0 ? '+' : ''}{change.toFixed(0)}% since last sale</p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {pages > 1 && (
                  <div className="mt-6 flex items-center justify-center gap-3 text-sm">
                    {page > 1 && <Link href={href(page - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-medium">Previous</Link>}
                    <span className="text-slate-500">Page {page} of {pages}</span>
                    {page < pages && <Link href={href(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-medium">Next</Link>}
                  </div>
                )}
              </>
            )}
          </div>

          <aside className="space-y-4">
            {summary && summary.count > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-semibold text-slate-900">Price summary</h3>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-xs text-slate-500">Median price</dt><dd className="text-lg font-bold text-slate-900">{gbp(summary.median)}</dd></div>
                  <div><dt className="text-xs text-slate-500">Average price</dt><dd className="text-lg font-bold text-slate-900">{gbp(summary.average)}</dd></div>
                  <div><dt className="text-xs text-slate-500">Lowest</dt><dd className="font-semibold text-slate-800">{gbp(summary.min)}</dd></div>
                  <div><dt className="text-xs text-slate-500">Highest</dt><dd className="font-semibold text-slate-800">{gbp(summary.max)}</dd></div>
                </dl>
                <p className="mt-3 text-xs text-slate-500">{summary.count.toLocaleString()} sales{summary.latest ? `, latest ${niceDate(summary.latest)}` : ''}</p>
                {summary.by_type.length > 0 && (
                  <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-sm">
                    {summary.by_type.map((t) => (
                      <li key={t.type || 'x'} className="flex justify-between"><span className="text-slate-600">{t.type ? PROPERTY_TYPES[t.type] : 'Unknown'}</span><span className="font-semibold text-slate-900">{gbp(t.median)}</span></li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {summary && summary.by_year.length > 1 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="mb-3 font-semibold text-slate-900">Median price by year</h3>
                <YearBars data={summary.by_year} />
              </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="font-semibold text-slate-900">On the market now</h3>
              <p className="mt-1 text-sm text-slate-500">See what&apos;s for sale in this area today.</p>
              <Link href={`/properties${q ? `?location=${encodeURIComponent(q)}` : ''}`} className="mt-3 block rounded-lg bg-[#124E50] px-3 py-2 text-center text-sm font-semibold text-white hover:opacity-90">Homes for sale</Link>
            </div>
          </aside>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
