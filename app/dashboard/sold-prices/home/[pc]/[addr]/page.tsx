export const runtime = 'edge';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { PrintButton } from '@/components/report/print-button';
import { SoldSearch } from '@/components/dashboard/sold-search';
import { PROPERTY_TYPES, gbp, gbpShort, niceDate, soldAddress, titleCase } from '@/lib/sold-utils';
import { pcFromSlug, pcSlug, type Sale } from '@/lib/sold-store';
import { SOLD_ATTRIBUTION } from '@/components/sold/sale-list';
import { addrKey, addrSlug, loadAddress, loadStreetSales, slugify } from '@/lib/sold-address';

export const metadata = { title: 'Sold price history', robots: { index: false } };
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : Math.round((s[n / 2 - 1] + s[n / 2]) / 2)) : 0; };
const mon = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const home = (s: Sale) => `/dashboard/sold-prices/home/${pcSlug(s.pc)}/${addrSlug(s)}`;

function PriceChart({ sales }: { sales: Sale[] }) {
  const pts = [...sales].reverse().map((s) => ({ t: new Date(s.date + 'T00:00:00Z').getTime(), p: s.price }));
  if (pts.length < 2) return null;
  const W = 560, H = 320, L = 52, B = 34, T = 24, R = 28;
  const y0 = new Date(pts[0].t).getUTCFullYear() - 1, y1 = new Date(pts[pts.length - 1].t).getUTCFullYear() + 1;
  const t0 = Date.UTC(y0, 0, 1), t1 = Date.UTC(y1, 0, 1);
  const max = Math.max(...pts.map((p) => p.p));
  const step = max > 1_500_000 ? 500_000 : max > 600_000 ? 200_000 : max > 250_000 ? 100_000 : 50_000;
  const top = Math.ceil(max / step) * step;
  const x = (t: number) => L + ((t - t0) / (t1 - t0)) * (W - L - R);
  const y = (p: number) => T + (1 - p / top) * (H - T - B);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const yearStep = y1 - y0 > 20 ? 5 : y1 - y0 > 10 ? 2 : 1;
  const years: number[] = []; for (let yr = Math.ceil(y0 / yearStep) * yearStep; yr <= y1; yr += yearStep) years.push(yr);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Sold price at this address over time">
      {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e5e5ea" /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#8e8e93">{v === 0 ? '£0' : gbpShort(v)}</text></g>)}
      {years.map((yr) => <text key={yr} x={x(Date.UTC(yr, 0, 1))} y={H - 10} textAnchor="middle" fontSize="12" fill="#8e8e93">{yr}</text>)}
      <polyline fill="none" stroke="#007AFF" strokeWidth="2.5" strokeLinejoin="round" points={pts.map((p) => `${x(p.t).toFixed(1)},${y(p.p).toFixed(1)}`).join(' ')} />
      {pts.map((p, i) => <g key={i}><circle cx={x(p.t)} cy={y(p.p)} r="5" fill="#007AFF" stroke="#fff" strokeWidth="2" />{i >= pts.length - 3 && <text x={x(p.t)} y={y(p.p) - 10} textAnchor={i === pts.length - 1 ? 'end' : 'middle'} fontSize="12" fontWeight="700" fill="#1d1d1f">{gbpShort(p.p)}</text>}</g>)}
    </svg>
  );
}

export default async function AgentSoldHome({ params, searchParams }: { params: { pc: string; addr: string }; searchParams: { t?: string; y?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const pc = pcFromSlug(params.pc);
  if (!pc) notFound();
  const r = await loadAddress(pc, params.addr);
  if (!r) notFound();
  const { out, sector, mine } = r;
  const a = mine[0], first = mine[mine.length - 1];
  const tenure = a.tenure === 'F' ? 'Freehold' : a.tenure === 'L' ? 'Leasehold' : '—';
  const full = `${soldAddress({ ...a, locality: '' })}, ${pc}`;
  const allTypes = searchParams.t === 'all';
  const years = searchParams.y === '2' ? 2 : searchParams.y === '10' ? 10 : 5;
  const base = `/dashboard/sold-prices/home/${pcSlug(pc)}/${params.addr}`;
  const href = (t: string, y: number) => `${base}${t === 'all' || y !== 5 ? `?${[t === 'all' ? 't=all' : '', y !== 5 ? `y=${y}` : ''].filter(Boolean).join('&')}` : ''}`;

  const streetSales = a.street ? await loadStreetSales(out, a.street) : [];
  const cutoff = new Date(); cutoff.setUTCFullYear(cutoff.getUTCFullYear() - years);
  const cut = cutoff.toISOString().slice(0, 10);
  const here = streetSales.filter((s) => s.date >= cut && (allTypes || (s.type === a.type && s.tenure === a.tenure))).sort((x, y) => (x.date < y.date ? 1 : -1));
  const hereKey = addrKey(a);
  const shown = here.slice(0, 30);

  const like = sector.filter((s) => s.type === a.type && s.tenure === a.tenure);
  const byYear = new Map<number, number[]>();
  for (const s of like) { const yr = Number(s.date.slice(0, 4)); (byYear.get(yr) || byYear.set(yr, []).get(yr)!).push(s.price); }
  const trend = Array.from(byYear.entries()).sort((x, y) => x[0] - y[0]).slice(-8).map(([yr, v]) => ({ yr, n: v.length, m: median(v) }));
  const tMax = Math.max(1, ...trend.map((t) => t.m));
  const sectorName = `${out} ${pc.split(' ')[1][0]}`;
  const Chip = ({ to, on, children }: { to: string; on: boolean; children: React.ReactNode }) => <Link href={to} className={`hv-chip ${on ? 'on' : ''}`}>{children}</Link>;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="hv-sold mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <p className="mb-2 text-sm print:hidden"><Link href="/dashboard/sold-prices" className="hv-link">Sold prices</Link>{a.street && <> / <Link href={`/dashboard/sold-prices?o=${out}&st=${slugify(a.street)}`} className="hv-link">{titleCase(a.street)}</Link></>}</p>
        <div className="print:hidden" style={{ maxWidth: 760, marginBottom: 18 }}><SoldSearch /></div>
        <h1 className="ag-display text-3xl font-semibold text-slate-900">{full}</h1>
        <p className="mb-5 text-sm text-slate-500">Sold price history from HM Land Registry</p>

        <div className="hv-sold-facts">
          {([['Last sold', niceDate(a.date)], ['Last price', gbp(a.price)], ['Sales on record', `${mine.length}, since ${first.date.slice(0, 4)}`], ['Type', PROPERTY_TYPES[a.type] || 'Property'], ['Tenure', tenure]] as const).map(([k, v]) => (
            <div key={k} className="hv-widget" style={{ padding: '14px 18px' }}><div className="hv-eyebrow">{k}</div><div className="hv-big-text" style={{ fontSize: '1.15rem' }}>{v}</div></div>
          ))}
        </div>

        <div className="hv-sold-grid" style={{ marginTop: 18, gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
          <div className="hv-widget" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="hv-sold-head"><b>Every sale at this address</b><span>as recorded</span></div>
            {mine.map((s, i) => {
              const prev = mine[i + 1]; const d = prev ? s.price - prev.price : null;
              return <div key={i} className="hv-sold-row" style={{ gridTemplateColumns: '130px 1fr' }}><b>{gbp(s.price)}</b><span>{niceDate(s.date)}{s.isNew ? ' (new build)' : ''}<small style={{ color: d == null ? '#8E8E93' : d >= 0 ? '#248A3D' : '#C4271C', fontWeight: 600 }}>{d == null ? 'First sale on record' : `${d >= 0 ? 'Up' : 'Down'} ${gbp(Math.abs(d))} since ${mon(prev.date)}`}</small></span></div>;
            })}
          </div>
          <div className="hv-widget">{mine.length > 1 ? <PriceChart sales={mine} /> : <p className="hv-muted">Only one sale is recorded here, so there is no price change to chart.</p>}</div>
        </div>

        {a.street && (
          <section style={{ marginTop: 26 }}>
            <h2 className="text-xl font-semibold text-slate-900">Other sales on {titleCase(a.street)}</h2>
            <div className="hv-chips print:hidden">
              <Chip to={href('same', years)} on={!allTypes}>Same type</Chip><Chip to={href('all', years)} on={allTypes}>All types</Chip><span className="hv-chip-gap" />
              {[2, 5, 10].map((y) => <Chip key={y} to={href(allTypes ? 'all' : 'same', y)} on={years === y}>Last {y} years</Chip>)}
            </div>
            <div className="hv-widget" style={{ padding: 0, overflow: 'hidden' }}>
              {shown.length === 0 && <p className="hv-muted" style={{ padding: 22 }}>No other sales match on this street in that time.</p>}
              {shown.map((s, i) => {
                const me = addrKey(s) === hereKey;
                return <div key={i} className="hv-sold-row" style={{ gridTemplateColumns: '120px minmax(0,1fr) 130px 150px', background: me ? 'rgba(0,122,255,0.07)' : undefined }}>
                  <b>{gbp(s.price)}</b>
                  <span>{me ? <b style={{ fontSize: 14 }}>{soldAddress({ saon: s.saon, paon: s.paon, street: s.street })} (this home)</b> : <Link href={home(s)} className="hv-link" style={{ fontWeight: 600 }}>{soldAddress({ saon: s.saon, paon: s.paon, street: s.street })}</Link>}<small>{s.pc}</small></span>
                  <span className="hv-muted" style={{ marginTop: 0 }}>{niceDate(s.date)}</span><span className="hv-muted" style={{ marginTop: 0 }}>{s.prevPrice ? `Previously ${gbp(s.prevPrice)}` : ''}</span></div>;
              })}
            </div>
            <p className="hv-muted" style={{ fontSize: 12 }}>{here.length > shown.length ? `Showing the latest ${shown.length} of ${here.length}. ` : ''}Bedrooms, size and condition are not in the Land Registry data, so these are not like-for-like.</p>
          </section>
        )}

        {trend.length > 1 && (
          <section style={{ marginTop: 26 }}>
            <h2 className="text-xl font-semibold text-slate-900">Middle sold price in {sectorName}, same type and tenure</h2>
            <div className="hv-widget" style={{ marginTop: 10 }}>
              {trend.map((t) => <div key={t.yr} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 120px', gap: 12, alignItems: 'center', padding: '6px 0', fontSize: 14 }}><span>{t.yr}</span><div style={{ background: 'rgba(0,122,255,0.12)', borderRadius: 99, height: 10 }}><div style={{ width: `${(t.m / tMax) * 100}%`, background: '#007AFF', borderRadius: 99, height: 10 }} /></div><span><b>{gbp(t.m)}</b> <small className="hv-muted">({t.n} sale{t.n === 1 ? '' : 's'})</small></span></div>)}
            </div>
          </section>
        )}
        <div className="hv-widget" style={{ marginTop: 22 }}>
          <div className="hv-eyebrow">What this page cannot tell you</div>
          <ul className="hv-muted" style={{ listStyle: 'disc', paddingLeft: 20, marginTop: 8 }}>
            <li>How many bedrooms or bathrooms the home has, how big it is, or what condition it is in. The Land Registry does not record these.</li>
            <li>Whether the home has been extended or improved between sales.</li>
            <li>What the home is worth today. Homeverb does not estimate values.</li>
            <li>Very recent sales. They are published some weeks after completion.</li>
          </ul>
        </div>
        <p className="mt-3 text-sm print:hidden">{a.street && <><Link href={`/dashboard/sold-prices?o=${out}&st=${slugify(a.street)}`} className="hv-link">All sales on {titleCase(a.street)}</Link> · </>}<Link href={`/dashboard/sold-prices?pc=${pcSlug(pc)}`} className="hv-link">All sales in {pc}</Link> · <Link href={`/dashboard/valuations`} className="hv-link">Valuation requests</Link></p>
        <div style={{ marginTop: 16 }} className="print:hidden"><PrintButton /></div>
        <p className="hv-muted" style={{ fontSize: 12, marginTop: 12 }}>This is not a valuation. Condition, size and position change what a home sells for.</p>
        <p className="hv-muted" style={{ fontSize: 11, marginTop: 4 }}>{SOLD_ATTRIBUTION}</p>
      </main>
    </div>
  );
}
