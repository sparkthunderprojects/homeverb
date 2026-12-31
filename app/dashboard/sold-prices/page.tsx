export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { PrintButton } from '@/components/report/print-button';
import { SoldPeekLink } from '@/components/dashboard/sold-peek';
import { SoldSearch } from '@/components/dashboard/sold-search';
import { SoldFilterBar } from '@/components/dashboard/sold-filter-bar';
import { YearBars } from '@/components/sold/year-bars';
import { SOLD_ATTRIBUTION } from '@/components/sold/sale-list';
import { getOutcode, getSectorRaw, getTown, getTownsIndex, toSales, summarise, applyFilters, pcFromSlug, pcSlug, type Sale } from '@/lib/sold-store';
import { loadStreetSales, addrSlug, slugify } from '@/lib/sold-address';
import { gbp, niceDate, soldAddress, titleCase, pctChange, PROPERTY_TYPES, sectorOf } from '@/lib/sold-utils';
import { lookupPostcode } from '@/lib/postcodes';

export const metadata = { title: 'Sold prices', robots: { index: false } };
type SP = Record<string, string | undefined>;
const PAGE = 50;

export default async function SoldPricesPage({ searchParams }: { searchParams: SP }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  let title = ''; let all: Sale[] = []; let samplePc: string | null = null;
  let area: { o: string; sectors: [string, number][]; streets: string[] } | null = null;
  let townAreas: { name: string; outcodes: [string, number][] } | null = null;
  const o = (searchParams.o || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (o && searchParams.st) {
    const meta = await getOutcode(o);
    const name = meta ? Object.keys(meta.streets).find((s) => slugify(s) === searchParams.st) : null;
    if (name) { all = await loadStreetSales(o, name); title = `${titleCase(name)}, ${o}`; }
  } else if (searchParams.pc) {
    const pc = pcFromSlug(searchParams.pc.replace(/\s+/g, ''));
    if (pc) { const [out, inn] = pc.split(' '); const raw = await getSectorRaw(out, inn[0]); all = raw ? toSales(raw).filter((s) => s.pc === pc) : []; title = pc; samplePc = pc; }
  } else if (searchParams.sec) {
    const [out, inn] = searchParams.sec.toUpperCase().split(' ');
    if (out && inn) { const raw = await getSectorRaw(out, inn[0]); all = raw ? toSales(raw) : []; title = `${out} ${inn[0]} area`; }
  } else if (o) {
    const meta = await getOutcode(o);
    if (meta) {
      area = { o, sectors: Object.entries(meta.sectors).sort((a, b) => a[0].localeCompare(b[0])), streets: Object.keys(meta.streets).sort().slice(0, 400) };
      all = toSales(meta.recent as any); title = `${o} area`;
    }
  } else if (searchParams.town) {
    const idx = (await getTownsIndex()) || [];
    const t = idx.find((x) => x[0] === decodeURIComponent(searchParams.town!).toLowerCase());
    const file = t ? await getTown(t[1]) : null;
    if (t && file) townAreas = { name: titleCase(t[0]), outcodes: [...file.outcodes].sort((a, b) => b[1] - a[1]).slice(0, 40) };
    title = townAreas ? townAreas.name : '';
  }
  if (!samplePc && all[0]) samplePc = all[0].pc;

  const types = (searchParams.types || '').split(',').filter((t) => t in PROPERTY_TYPES);
  const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : null);
  const filtered = applyFilters(all, { types, min: num(searchParams.min), max: num(searchParams.max), from: num(searchParams.from), to: num(searchParams.to), tenure: searchParams.tenure || '', isNew: searchParams.new || '', sort: searchParams.sort || 'date_desc' });
  const sum = summarise(filtered);
  const page = Math.max(1, num(searchParams.page) || 1);
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const pages = Math.ceil(filtered.length / PAGE);

  let trend: { change: number | null; name: string } | null = null;
  if (samplePc && filtered.length) {
    const info = await lookupPostcode(samplePc);
    if (info?.laCode) { const { data: h } = await supabase.from('hpi_latest').select('name, change_12m').eq('code', info.laCode).maybeSingle(); if (h) trend = { change: h.change_12m, name: h.name }; }
  }

  const { data: props } = await supabase.from('properties').select('id, address_line_1, town, postcode').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer', 'sstc']).not('postcode', 'is', null).limit(60);
  const seen = new Set<string>(); const near: { label: string; sec: string; n: number }[] = [];
  const yearAgo = new Date(); yearAgo.setFullYear(yearAgo.getFullYear() - 1); const yIso = yearAgo.toISOString().slice(0, 10);
  for (const p of (props || []) as any[]) {
    const sec = sectorOf(p.postcode); if (!sec || seen.has(sec) || near.length >= 5) continue; seen.add(sec);
    const [out, inn] = sec.split(' '); const raw = await getSectorRaw(out, inn);
    near.push({ label: [p.address_line_1, p.town].filter(Boolean).join(', ') || p.postcode, sec, n: raw ? toSales(raw).filter((s) => s.date.slice(0, 10) >= yIso).length : 0 });
  }

  const pageHref = (n: number) => '/dashboard/sold-prices?' + Object.entries({ ...searchParams, page: n > 1 ? String(n) : undefined }).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join('&');
  const showFilters = !!title && !townAreas;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="hv-sold mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Sold prices</h1>
        <p className="mb-4 text-sm text-slate-500">HM Land Registry sales, 1995 onwards, for England and Wales. Search by town, postcode, street or address.</p>
        <div className="print:hidden" style={{ maxWidth: 820 }}><SoldSearch /></div>

        {!title ? (
          <p className="mt-6 text-sm text-slate-600">Start typing a street with a town or postcode (for example <i>Alder Road Didsbury</i>), a full postcode, a district such as <i>M20</i>, or a town, and pick from the list.</p>
        ) : townAreas ? (
          <div className="hv-widget" style={{ marginTop: 20 }}>
            <div className="hv-eyebrow">{townAreas.name}</div>
            <div className="hv-big-text" style={{ fontSize: '1.4rem' }}>Pick a postcode district</div>
            <div className="hv-chips" style={{ marginBottom: 0 }}>{townAreas.outcodes.map(([c, n]) => <Link key={c} href={`/dashboard/sold-prices?o=${c}`} className="hv-chip">{c} <small style={{ opacity: 0.7 }}>{n.toLocaleString()}</small></Link>)}</div>
          </div>
        ) : (
          <>
            {showFilters && !area && <SoldFilterBar />}
            <div className="hv-sold-grid" style={{ marginTop: area ? 20 : 0 }}>
              <div>
                <div className="hv-widget" style={{ padding: 0, overflow: 'hidden' }}>
                  <div className="hv-sold-head"><b>{title}{area ? ': latest sales' : ''}</b><span>{filtered.length.toLocaleString()} sale{filtered.length === 1 ? '' : 's'}{pages > 1 ? ` · page ${page} of ${pages}` : ''}</span></div>
                  {rows.length === 0 && <p className="hv-muted" style={{ padding: 22 }}>No sales match these filters. Clear a filter or widen the dates.</p>}
                  {rows.map((s, i) => {
                    const d = s.prevPrice ? s.price - s.prevPrice : null; const pct = pctChange(s.price, s.prevPrice);
                    return (
                      <div key={i} className="hv-sold-row">
                        <b>{gbp(s.price)}</b>
                        <span><SoldPeekLink pc={pcSlug(s.pc)} addr={addrSlug(s)} label={soldAddress({ ...s, locality: '', town: '' })} streetHref={s.street ? `/dashboard/sold-prices?o=${s.pc.split(' ')[0]}&st=${slugify(s.street)}` : undefined} /><small>{s.pc} · {niceDate(s.date)}</small></span>
                        <span className="hv-muted" style={{ marginTop: 0 }}>{[PROPERTY_TYPES[s.type], s.tenure === 'F' ? 'Freehold' : s.tenure === 'L' ? 'Leasehold' : null, s.isNew ? 'New build' : null].filter(Boolean).join(' · ')}</span>
                        <span style={{ color: d == null ? '#8E8E93' : d >= 0 ? '#248A3D' : '#C4271C', fontWeight: 600 }}>{d == null ? 'First sale on record' : `${d >= 0 ? '+' : '-'}${gbp(Math.abs(d))}`}{pct != null && <small style={{ display: 'inline', marginLeft: 6, fontWeight: 400, color: '#8E8E93' }}>{pct >= 0 ? '+' : ''}{pct.toFixed(0)}% since last sale</small>}</span>
                      </div>
                    );
                  })}
                  {pages > 1 && <div className="hv-sold-pager print:hidden">{page > 1 ? <Link href={pageHref(page - 1)} className="hv-btn-soft">Previous</Link> : <span />}{page < pages ? <Link href={pageHref(page + 1)} className="hv-btn-blue">Next</Link> : <span />}</div>}
                </div>
                {area && (
                  <>
                    <div className="hv-widget" style={{ marginTop: 16 }}><div className="hv-eyebrow">Postcode sectors in {area.o}</div><div className="hv-chips" style={{ marginBottom: 0 }}>{area.sectors.map(([s, n]) => <Link key={s} href={`/dashboard/sold-prices?sec=${encodeURIComponent(`${area!.o} ${s}`)}`} className="hv-chip">{area!.o} {s} <small style={{ opacity: 0.7 }}>{Number(n).toLocaleString()}</small></Link>)}</div></div>
                    <div className="hv-widget" style={{ marginTop: 16 }}><div className="hv-eyebrow">Streets in {area.o}</div><div className="hv-chips" style={{ marginBottom: 0 }}>{area.streets.map((s) => <Link key={s} href={`/dashboard/sold-prices?o=${area!.o}&st=${slugify(s)}`} className="hv-chip">{titleCase(s)}</Link>)}</div></div>
                  </>
                )}
              </div>
              <div>
                <div className="hv-widget">
                  <div className="hv-eyebrow">Price summary</div>
                  {sum.median != null ? (<>
                    <div className="hv-big-text" style={{ fontSize: '2rem' }}>{gbp(sum.median)}</div>
                    <div className="hv-muted">median price · <b>{sum.count.toLocaleString()}</b> sale{sum.count === 1 ? '' : 's'}{sum.latest ? `, latest ${niceDate(sum.latest)}` : ''}</div>
                    <div className="hv-sold-kv"><span>Average</span><b>{gbp(sum.average)}</b><span>Lowest</span><b>{gbp(sum.min)}</b><span>Highest</span><b>{gbp(sum.max)}</b></div>
                    {sum.by_type.length > 0 && <div className="hv-sold-kv" style={{ borderTop: '1px solid rgba(60,60,67,0.08)', paddingTop: 10 }}>{sum.by_type.map((t) => [<span key={t.type + 'l'}>{PROPERTY_TYPES[t.type]}</span>, <b key={t.type}>{gbp(t.median)}</b>])}</div>}
                    {trend?.change != null && <div className="hv-muted" style={{ marginTop: 10 }}>{trend.name} average prices {trend.change >= 0 ? 'up' : 'down'} <b>{Math.abs(trend.change).toFixed(1)}%</b> in 12 months</div>}
                  </>) : <p className="hv-muted">Nothing to summarise yet.</p>}
                  <div style={{ marginTop: 14 }} className="print:hidden"><PrintButton /></div>
                </div>
                {sum.by_year.length > 1 && <div className="hv-widget" style={{ marginTop: 16 }}><div className="hv-eyebrow" style={{ marginBottom: 12 }}>Median price by year</div><YearBars data={sum.by_year} /></div>}
                {near.length > 0 && (
                  <div className="hv-widget print:hidden" style={{ marginTop: 16 }}>
                    <div className="hv-eyebrow">Near your listings</div>
                    {near.map((n) => <Link key={n.sec} href={`/dashboard/sold-prices?sec=${encodeURIComponent(n.sec)}`} className="hv-sold-near"><span><b>{n.label}</b><small>{n.n} sold in {n.sec} in the last year</small></span><em>View</em></Link>)}
                  </div>
                )}
              </div>
            </div>
            <p className="hv-muted" style={{ fontSize: 12, marginTop: 12 }}>This is not a valuation. Condition, size and position change what a home sells for. Bedrooms and floor area are not in Land Registry data.</p>
            <p className="hv-muted" style={{ fontSize: 11, marginTop: 4 }}>{SOLD_ATTRIBUTION}</p>
          </>
        )}
      </main>
    </div>
  );
}
