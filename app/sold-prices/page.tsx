export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Building2, History, MapPin, SearchX, TrendingUp } from 'lucide-react';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SoldFilters } from '@/components/sold/sold-filters';
import { SaleList, SOLD_ATTRIBUTION } from '@/components/sold/sale-list';
import { SummaryAside } from '@/components/sold/summary-aside';
import { YearBars } from '@/components/sold/year-bars';
import { PROPERTY_TYPES, gbp, titleCase } from '@/lib/sold-utils';
import {
  applyFilters, getOutcode, getOutcodeSummary, getSectorRaw, getTown, getTownsIndex, parseQuery, pcSlug, summarise, toSales,
  type Filters, type Sale,
} from '@/lib/sold-store';

export const metadata: Metadata = {
  title: 'Sold house prices | Homeverb',
  description: 'Search what homes have sold for by postcode, street or town. Every sale recorded by HM Land Registry since 1995, with price changes and area averages.',
};

const PAGE = 20;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function SoldPricesPage({ searchParams }: { searchParams: { [k: string]: string | string[] | undefined } }) {
  const q = one(searchParams.q).slice(0, 80).trim();
  const filters: Filters = {
    types: one(searchParams.types).split(',').filter((t) => t in PROPERTY_TYPES),
    min: Number(one(searchParams.min)) || null,
    max: Number(one(searchParams.max)) || null,
    from: Number(one(searchParams.from)) || null,
    to: Number(one(searchParams.to)) || null,
    tenure: one(searchParams.tenure),
    isNew: one(searchParams.new),
    sort: one(searchParams.sort) || 'date_desc',
  };
  const page = Math.max(1, Number(one(searchParams.page)) || 1);
  const href = (p: number) => {
    const u = new URLSearchParams();
    Object.entries(searchParams).forEach(([k, v]) => { const s = one(v); if (s && k !== 'page') u.set(k, s); });
    u.set('page', String(p));
    return `/sold-prices?${u.toString()}`;
  };
  const frame = (children: React.ReactNode) => (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      {children}
      <PublicFooter />
    </div>
  );

  /* ---------- landing ---------- */
  if (!q) {
    const idx = (await getTownsIndex()) || [];
    const towns = [...idx].sort((a, b) => b[2] - a[2]).slice(0, 12);
    return frame(
      <>
        <section aria-label="Search sold prices" className="relative flex min-h-[420px] items-center justify-center overflow-hidden bg-[#124E50] bg-cover bg-center px-4 py-14 text-center text-white" style={{ backgroundImage: "url('/home-hero.webp')" }}>
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d3a3c]/75 via-[#0d3a3c]/70 to-[#0d3a3c]/85" aria-hidden />
          <div className="relative z-10 w-full max-w-3xl">
            <h1 className="text-4xl font-extrabold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-5xl">Sold house prices</h1>
            <p className="mx-auto mt-3 max-w-xl text-lg text-white sm:text-xl">Every sale recorded in England and Wales since 1995, street by street.</p>
            <div className="mx-auto mt-7 text-left"><SoldFilters big /></div>
          </div>
        </section>
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-4 md:grid-cols-3">
            {([
              [History, 'Every sale at an address', 'See each time a home has sold, with the price change between sales.'],
              [TrendingUp, 'Area price trends', 'Median and average prices for a postcode area, by property type and year.'],
              [Building2, 'Filter by what matters', 'Property type, price, date sold, new builds and tenure.'],
            ] as const).map(([Icon, t, d]) => (
              <div key={t} className="rounded-2xl border border-slate-200 bg-white p-6">
                <Icon className="h-7 w-7 text-teal-700" />
                <h2 className="mt-3 text-lg font-bold text-slate-900">{t}</h2>
                <p className="mt-1 text-sm text-slate-600">{d}</p>
              </div>
            ))}
          </div>
          {towns.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">Popular areas</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {towns.map(([name, , n]) => (
                  <Link key={name} href={`/sold-prices?q=${encodeURIComponent(name)}`} className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-400 hover:shadow-sm">
                    <MapPin className="h-4 w-4 text-teal-700" />
                    <p className="mt-1 font-semibold text-slate-900">{titleCase(name)}</p>
                    <p className="text-xs text-slate-500">{n.toLocaleString()} sales recorded</p>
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
          <p className="mt-8 text-xs text-slate-400">{SOLD_ATTRIBUTION}</p>
        </main>
      </>,
    );
  }

  const parsed = parseQuery(q);
  if (parsed.kind === 'postcode') redirect(`/sold-prices/postcode/${pcSlug(parsed.pc)}`);

  const empty = (msg?: string) => frame(
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">Sold house prices</h1>
      <div className="mb-6"><SoldFilters /></div>
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-center">
        <SearchX className="mb-3 h-12 w-12 text-slate-300" />
        <h3 className="text-lg font-medium text-slate-900">No sales found</h3>
        <p className="mt-1 max-w-md text-sm text-slate-500">{msg || 'Try a postcode such as LS25 or LS25 1AB, a town, or a street with its postcode area, such as High Street LS25.'}</p>
        <Link href="/sold-prices" className="mt-4 rounded-lg bg-[#124E50] px-4 py-2 text-sm font-medium text-white hover:opacity-90">Start again</Link>
      </div>
    </main>,
  );

  /* ---------- town ---------- */
  if (parsed.kind === 'text') {
    const idx = (await getTownsIndex()) || [];
    const up = parsed.text;
    const exact = idx.find((t) => t[0] === up);
    const partial = idx.filter((t) => t[0].startsWith(up) || t[0].includes(up)).sort((a, b) => b[2] - a[2]).slice(0, 15);
    const hit = exact || (partial.length === 1 ? partial[0] : null);
    if (!hit) {
      if (partial.length === 0) return empty(`We couldn't find "${q}". Try a postcode, or a town name.`);
      return frame(
        <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <h1 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">Did you mean…</h1>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {partial.map(([name, , n]) => (
              <li key={name}><Link href={`/sold-prices?q=${encodeURIComponent(name)}`} className="flex justify-between p-4 hover:bg-slate-50"><span className="font-semibold text-slate-900">{titleCase(name)}</span><span className="text-sm text-slate-500">{n.toLocaleString()} sales</span></Link></li>
            ))}
          </ul>
        </main>,
      );
    }
    const [town, summary] = await Promise.all([getTown(hit[1]), getOutcodeSummary()]);
    if (!town) return empty();
    return frame(
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Sold house prices in {titleCase(town.name)}</h1>
        <p className="mb-4 text-sm text-slate-500">{hit[2].toLocaleString()} sales recorded. Choose a postcode area to see the sales.</p>
        <div className="mb-6"><SoldFilters /></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {town.outcodes.slice(0, 40).map(([o, n]) => {
            const s = summary?.[o];
            return (
              <Link key={o} href={`/sold-prices?q=${o}`} className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-400 hover:shadow-sm">
                <p className="text-lg font-bold text-slate-900">{o}</p>
                <p className="text-xs text-slate-500">{n.toLocaleString()} sales in {titleCase(town.name)}</p>
                {s && <p className="mt-1 text-sm text-slate-700">Median {gbp(s[1])} <span className="text-xs text-slate-400">({s[2]})</span></p>}
              </Link>
            );
          })}
        </div>
        <p className="mt-8 text-xs text-slate-400">{SOLD_ATTRIBUTION}</p>
      </main>,
    );
  }

  /* ---------- sector / outcode / street ---------- */
  let sales: Sale[] = [];
  let title = '';
  let note = '';
  let sectorLinks: { d: string; n: number }[] = [];
  let preSummary = null as ReturnType<typeof summarise> | null;
  let outcodeForYears: Record<string, [number, number, number]> | null = null;

  if (parsed.kind === 'sector') {
    const raw = await getSectorRaw(parsed.outcode, parsed.sector);
    if (!raw) return empty();
    sales = toSales(raw);
    title = `${parsed.outcode} ${parsed.sector}`;
  } else if (parsed.kind === 'outcode') {
    const meta = await getOutcode(parsed.outcode);
    if (!meta) return empty();
    sales = toSales(meta.recent);
    title = parsed.outcode;
    note = `Showing the ${meta.recent.length} most recent of ${meta.n.toLocaleString()} sales in ${parsed.outcode}. Choose a postcode sector below to see them all.`;
    sectorLinks = Object.entries(meta.sectors).map(([d, n]) => ({ d, n }));
    outcodeForYears = meta.stats;
  } else {
    const meta = await getOutcode(parsed.outcode);
    if (!meta) return empty();
    const words = parsed.street.split(' ').filter(Boolean);
    const names = Object.keys(meta.streets);
    const exact = names.find((n) => n === parsed.street);
    const matches = exact ? [exact] : names.filter((n) => words.every((w) => n.includes(w)));
    if (matches.length === 0) return empty(`No street matching "${parsed.street}" in ${parsed.outcode}.`);
    if (matches.length > 1) {
      return frame(
        <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <h1 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">Which street in {parsed.outcode}?</h1>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {matches.slice(0, 30).map((s) => (
              <li key={s}><Link href={`/sold-prices?q=${encodeURIComponent(`${s} ${parsed.outcode}`)}`} className="block p-4 font-medium text-slate-900 hover:bg-slate-50">{titleCase(s)}</Link></li>
            ))}
          </ul>
        </main>,
      );
    }
    const street = matches[0];
    const secs = meta.streets[street].split('');
    const raws = await Promise.all(secs.map((d) => getSectorRaw(parsed.outcode, d)));
    const all = toSales(raws.flatMap((r) => r || []).sort((a, b) => (a[1] < b[1] ? 1 : -1)));
    sales = all.filter((s) => s.street === street);
    title = `${titleCase(street)}, ${parsed.outcode}`;
  }

  if (sales.length === 0) return empty();
  const filtered = applyFilters(sales, filters);
  const summary = preSummary || summarise(filtered);
  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const pageRows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const yearly = outcodeForYears && !Object.values(filters).some((v) => (Array.isArray(v) ? v.length : v && v !== 'date_desc'))
    ? Object.entries(outcodeForYears).map(([y, v]) => ({ year: Number(y), count: v[0], median: v[1] }))
    : null;
  const finalSummary = yearly ? { ...summary, by_year: yearly } : summary;

  return frame(
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Sold house prices in {title}</h1>
      <p className="mb-4 text-sm text-slate-500">{total.toLocaleString()} sales {note ? '' : 'found'}{note && ` · ${note}`}</p>
      <div className="mb-6"><SoldFilters /></div>
      {sectorLinks.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {sectorLinks.map(({ d, n }) => (
            <Link key={d} href={`/sold-prices?q=${encodeURIComponent(`${title} ${d}`)}`} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-teal-400">{title} {d} <span className="text-xs text-slate-400">({n.toLocaleString()})</span></Link>
          ))}
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          {pageRows.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">No sales match these filters.</div>
          ) : (
            <>
              <SaleList sales={pageRows} />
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
        <SummaryAside summary={finalSummary} location={parsed.outcode} />
      </div>
      <p className="mt-8 text-xs text-slate-400">{SOLD_ATTRIBUTION}</p>
    </main>,
  );
}
