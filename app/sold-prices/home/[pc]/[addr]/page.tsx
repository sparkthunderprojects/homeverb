export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SellCta } from '@/components/sold/sell-cta';
import { StreetAlert } from '@/components/sold/street-alert';
import { SoldFilters } from '@/components/sold/sold-filters';
import { PROPERTY_TYPES, gbp, gbpShort, niceDate, soldAddress, titleCase } from '@/lib/sold-utils';
import { pcFromSlug, pcSlug, type Sale } from '@/lib/sold-store';
import { addressHref, addrKey, loadAddress, loadStreetSales, streetHref } from '@/lib/sold-address';

const TYPE_PLURAL: Record<string, string> = { D: 'Detached houses', S: 'Semi-detached houses', T: 'Terraced houses', F: 'Flats and maisonettes', O: 'Other properties' };
const mon = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : Math.round((s[n / 2 - 1] + s[n / 2]) / 2)) : 0; };

export async function generateMetadata({ params }: { params: { pc: string; addr: string } }): Promise<Metadata> {
  const pc = pcFromSlug(params.pc);
  const r = pc ? await loadAddress(pc, params.addr) : null;
  if (!pc || !r) return { title: 'Address not found | Homeverb' };
  const a = r.mine[0];
  const name = `${soldAddress({ ...a, locality: '' })}, ${pc}`;
  return {
    title: `${name} sold price history | Homeverb`,
    description: `Every sale recorded at ${name}: dates, prices and the change between sales, from HM Land Registry.`,
    alternates: { canonical: `/sold-prices/home/${pcSlug(pc)}/${params.addr}` },
  };
}

function PriceChart({ sales }: { sales: Sale[] }) {
  const pts = [...sales].reverse().map((s) => ({ t: new Date(s.date + 'T00:00:00Z').getTime(), p: s.price }));
  if (pts.length < 2) return null;
  const W = 560, H = 360, L = 52, B = 34, T = 24, R = 28;
  const y0 = new Date(pts[0].t).getUTCFullYear() - 1;
  const y1 = new Date(pts[pts.length - 1].t).getUTCFullYear() + 1;
  const t0 = Date.UTC(y0, 0, 1), t1 = Date.UTC(y1, 0, 1);
  const max = Math.max(...pts.map((p) => p.p));
  const step = max > 1_500_000 ? 500_000 : max > 600_000 ? 200_000 : max > 250_000 ? 100_000 : 50_000;
  const top = Math.ceil(max / step) * step;
  const x = (t: number) => L + ((t - t0) / (t1 - t0)) * (W - L - R);
  const y = (p: number) => T + (1 - p / top) * (H - T - B);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const yearStep = y1 - y0 > 20 ? 5 : y1 - y0 > 10 ? 2 : 1;
  const years: number[] = []; for (let yr = Math.ceil(y0 / yearStep) * yearStep; yr <= y1; yr += yearStep) years.push(yr);
  const showLabel = (i: number) => i >= pts.length - 3;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Sold price at this address over time">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e2e8f0" />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="13" fill="#64748b">{v === 0 ? '£0' : gbpShort(v)}</text>
        </g>
      ))}
      {years.map((yr) => <text key={yr} x={x(Date.UTC(yr, 0, 1))} y={H - 10} textAnchor="middle" fontSize="13" fill="#64748b">{yr}</text>)}
      <polyline fill="none" stroke="#0f766e" strokeWidth="2.5" points={pts.map((p) => `${x(p.t).toFixed(1)},${y(p.p).toFixed(1)}`).join(' ')} />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={x(p.t)} cy={y(p.p)} r="4.5" fill="#0f766e" stroke="#fff" strokeWidth="1.5" />
          {showLabel(i) && <text x={x(p.t)} y={y(p.p) - 10} textAnchor={i === pts.length - 1 ? 'end' : 'middle'} fontSize="13" fontWeight="700" fill="#0f172a">{gbpShort(p.p)}</text>}
        </g>
      ))}
    </svg>
  );
}

export default async function AddressPage({ params, searchParams }: { params: { pc: string; addr: string }; searchParams: { [k: string]: string | string[] | undefined } }) {
  const pc = pcFromSlug(params.pc);
  if (!pc) notFound();
  const r = await loadAddress(pc, params.addr);
  if (!r) notFound();
  const { out, sector, mine } = r;
  const a = mine[0];
  const first = mine[mine.length - 1];
  const typeName = PROPERTY_TYPES[a.type] || 'Property';
  const tenure = a.tenure === 'F' ? 'Freehold' : a.tenure === 'L' ? 'Leasehold' : '—';
  const full = `${soldAddress({ ...a, locality: '' })}, ${pc}`;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';
  const allTypes = one(searchParams.t) === 'all';
  const years = one(searchParams.y) === '2' ? 2 : one(searchParams.y) === '10' ? 10 : 5;
  const chipHref = (t: string, y: number) => `/sold-prices/home/${pcSlug(pc)}/${params.addr}${t === 'all' || y !== 5 ? `?${[t === 'all' ? 't=all' : '', y !== 5 ? `y=${y}` : ''].filter(Boolean).join('&')}` : ''}`;

  /* Other sales on the same street */
  const street = a.street;
  const streetSales = street ? await loadStreetSales(out, street) : [];
  const cutoff = new Date(); cutoff.setUTCFullYear(cutoff.getUTCFullYear() - years);
  const cut = cutoff.toISOString().slice(0, 10);
  const here = streetSales
    .filter((s) => s.date >= cut && (allTypes || (s.type === a.type && s.tenure === a.tenure)))
    .sort((x, y) => (x.date < y.date ? 1 : -1));
  const hereKey = addrKey(a);
  const shown = here.slice(0, 20);
  const thisInList = here.some((s) => addrKey(s) === hereKey);

  /* Sector price trend for homes like this one */
  const like = sector.filter((s) => s.type === a.type && s.tenure === a.tenure);
  const byYear = new Map<number, number[]>();
  for (const s of like) { const yr = Number(s.date.slice(0, 4)); (byYear.get(yr) || byYear.set(yr, []).get(yr)!).push(s.price); }
  const nowYear = new Date().getUTCFullYear();
  const trend = Array.from(byYear.entries()).sort((x, y) => x[0] - y[0]).slice(-8).map(([yr, v]) => ({ yr, n: v.length, m: median(v) }));
  const trendMax = Math.max(1, ...trend.map((t) => t.m));
  const sectorName = `${out} ${pc.split(' ')[1][0]}`;

  const h2 = 'text-xl font-bold tracking-tight text-slate-900';
  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm font-medium ${on ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400'}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <nav className="mb-3 text-sm text-slate-500" aria-label="Breadcrumb">
          <Link href="/sold-prices" className="font-medium text-teal-700 hover:underline">Sold prices</Link> / <Link href={`/sold-prices/area/${out}`} className="hover:underline">{out}</Link>
          {street && <> / <Link href={streetHref(out, street)} className="hover:underline">{titleCase(street)}</Link></>} / <span className="text-slate-700">{soldAddress({ saon: a.saon, paon: a.paon, street: a.street })}</span>
        </nav>
        <div className="mb-5"><SoldFilters searchOnly /></div>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{full}</h1>
        <p className="mt-1 text-slate-600">Sold price history from HM Land Registry</p>

        <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[3px] border border-slate-200 bg-slate-200 sm:grid-cols-5">
          {([
            ['Last sold', niceDate(a.date)],
            ['Last price', gbp(a.price)],
            ['Sales on record', `${mine.length}, since ${first.date.slice(0, 4)}`],
            ['Type', typeName],
            ['Tenure', tenure],
          ] as const).map(([k, v]) => (
            <div key={k} className="bg-white p-3.5"><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-0.5 text-sm font-bold text-slate-900 sm:text-base">{v}</dd></div>
          ))}
        </dl>

        <section className="mt-9" aria-labelledby="every-sale">
          <h2 id="every-sale" className={h2}>Every sale at this address</h2>
          <p className="mt-1 text-sm text-slate-600">Prices are shown as recorded. They are not adjusted for inflation or for work done to the home.</p>
          <div className="mt-4 grid gap-5 lg:grid-cols-2">
            <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500"><th className="px-4 py-2.5 font-medium">Sold</th><th className="px-4 py-2.5 font-medium">Price</th><th className="px-4 py-2.5 font-medium">Change</th></tr></thead>
                <tbody>
                  {mine.map((s, i) => {
                    const prev = mine[i + 1];
                    const diff = prev ? s.price - prev.price : null;
                    return (
                      <tr key={`${s.date}-${i}`} className="border-b border-slate-100 last:border-0">
                        <td className="px-4 py-3 text-slate-700">{niceDate(s.date)}{s.isNew ? ' (new build)' : ''}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{gbp(s.price)}</td>
                        <td className={`px-4 py-3 text-xs font-semibold ${diff == null ? 'text-slate-500' : diff >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                          {diff == null ? 'First sale on record' : `${diff >= 0 ? 'Up' : 'Down'} ${gbp(Math.abs(diff))} since ${mon(prev.date)}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="rounded-[3px] border border-slate-200 bg-white p-3">
              {mine.length > 1 ? <PriceChart sales={mine} /> : <p className="p-6 text-sm text-slate-500">Only one sale is recorded at this address, so there is no price change to chart.</p>}
            </div>
          </div>
        </section>

        {street && (
          <section className="mt-10" aria-labelledby="street-sales">
            <h2 id="street-sales" className={h2}>Other sales on {titleCase(street)}</h2>
            <p className="mt-1 text-sm text-slate-600">{allTypes ? 'All property types' : `${TYPE_PLURAL[a.type] || 'Properties'}, ${tenure.toLowerCase()}`}, last {years === 2 ? '2 years' : `${years} years`}.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={chipHref('same', years)} className={chip(!allTypes)}>{TYPE_PLURAL[a.type] || 'Same type'}</Link>
              <Link href={chipHref('all', years)} className={chip(allTypes)}>All property types</Link>
              <span className="mx-1 hidden w-px bg-slate-200 sm:block" />
              {[2, 5, 10].map((y) => <Link key={y} href={chipHref(allTypes ? 'all' : 'same', y)} className={chip(years === y)}>Last {y} years</Link>)}
            </div>
            {shown.length === 0 ? (
              <p className="mt-4 rounded-[3px] border border-slate-200 bg-white p-5 text-sm text-slate-600">No other sales match on this street in that time.</p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-[3px] border border-slate-200 bg-white">
                <table className="w-full min-w-[560px] text-sm">
                  <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500"><th className="px-4 py-2.5 font-medium">Sold</th><th className="px-4 py-2.5 font-medium">Address</th><th className="px-4 py-2.5 font-medium">Price</th><th className="px-4 py-2.5 font-medium">Previous sale at this address</th></tr></thead>
                  <tbody>
                    {shown.map((s, i) => {
                      const me = addrKey(s) === hereKey;
                      return (
                        <tr key={`${s.date}-${i}`} className={`border-b border-slate-100 last:border-0 ${me ? 'bg-teal-50' : ''}`}>
                          <td className="px-4 py-3 text-slate-700">{niceDate(s.date)}</td>
                          <td className="px-4 py-3">{me ? <span className="font-semibold text-slate-900">{soldAddress({ saon: s.saon, paon: s.paon, street: s.street })} (this home)</span> : <Link href={addressHref(s)} className="font-semibold text-teal-700 hover:underline">{soldAddress({ saon: s.saon, paon: s.paon, street: s.street })}</Link>}</td>
                          <td className="px-4 py-3 font-bold text-slate-900">{gbp(s.price)}</td>
                          <td className="px-4 py-3 text-slate-600">{s.prevPrice ? gbp(s.prevPrice) : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-2 text-xs text-slate-500">{here.length > shown.length ? `Showing the latest ${shown.length} of ${here.length}. ` : ''}{thisInList ? '' : 'This home has not sold in this period. '}Bedrooms, size and condition are not recorded, so homes on the same street can sell for very different prices.</p>
          </section>
        )}

        {trend.length > 1 && (
          <section className="mt-10" aria-labelledby="sector-trend">
            <h2 id="sector-trend" className={h2}>{TYPE_PLURAL[a.type] || 'Property'} sale prices in {sectorName}</h2>
            <p className="mt-1 text-sm text-slate-600">Median price of {tenure.toLowerCase()} {typeName.toLowerCase()} sales across the postcode sector, by year sold.</p>
            <div className="mt-4 rounded-[3px] border border-slate-200 bg-white p-4">
              <div className="flex h-44 items-end gap-2" role="img" aria-label={`Median sold price by year in ${sectorName}`}>
                {trend.map((t) => (
                  <div key={t.yr} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                    <span className="mb-1 text-[11px] font-semibold text-slate-700">{gbpShort(t.m)}</span>
                    <div className="w-full rounded-t-[3px] bg-teal-600" style={{ height: `${Math.max(6, (t.m / trendMax) * 100)}%` }} />
                  </div>
                ))}
              </div>
              <div className="mt-1 flex gap-2">{trend.map((t) => <span key={t.yr} className="min-w-0 flex-1 text-center text-[11px] text-slate-600">{t.yr}{t.yr === nowYear ? '*' : ''}<br /><span className="text-slate-400">{t.n} sales</span></span>)}</div>
              {trend.some((t) => t.yr === nowYear) && <p className="mt-2 text-xs text-slate-500">* Year so far.</p>}
            </div>
          </section>
        )}

        <section className="mt-10 rounded-[3px] border border-slate-200 bg-white p-5" aria-labelledby="cannot-tell">
          <h2 id="cannot-tell" className="text-base font-bold text-slate-900">What this page cannot tell you</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>How many bedrooms or bathrooms the home has, how big it is, or what condition it is in. The Land Registry does not record these.</li>
            <li>Whether the home has been extended or improved between sales.</li>
            <li>What the home is worth today. Homeverb does not estimate values.</li>
            <li>Very recent sales. They are published some weeks after completion.</li>
          </ul>
        </section>

        {street && <StreetAlert street={titleCase(street)} outcode={out} />}
        <SellCta area={`${soldAddress({ saon: a.saon, paon: a.paon, street: a.street })}, ${pc}`} postcode={pc} />

        <p className="mt-8 text-xs text-slate-500">Source: HM Land Registry Price Paid Data, Crown copyright, Open Government Licence v3.0. England and Wales only.</p>
        <p className="mt-2 text-sm">
          {street && <><Link href={streetHref(out, street)} className="font-medium text-teal-700 hover:underline">All sales on {titleCase(street)}</Link> · </>}
          <Link href={`/sold-prices/postcode/${pcSlug(pc)}`} className="font-medium text-teal-700 hover:underline">All sales in {pc}</Link>
          {a.town && <> · <Link href={`/properties?q=${encodeURIComponent(titleCase(a.town))}`} className="font-medium text-teal-700 hover:underline">Homes for sale in {titleCase(a.town)}</Link></>}
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
