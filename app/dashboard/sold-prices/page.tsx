export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { PrintButton } from '@/components/report/print-button';
import { SoldSearch } from '@/components/dashboard/sold-search';
import { getOutcode, getSectorRaw, toSales, summarise, pcFromSlug, pcSlug, type Sale } from '@/lib/sold-store';
import { loadStreetSales, addrSlug, slugify } from '@/lib/sold-address';
import { gbp, gbpShort, niceDate, soldAddress, titleCase, PROPERTY_TYPES, sectorOf } from '@/lib/sold-utils';
import { lookupPostcode } from '@/lib/postcodes';

export const metadata = { title: 'Sold prices', robots: { index: false } };
type SP = { pc?: string; o?: string; st?: string; sec?: string; y?: string; t?: string };

const sortNew = (a: Sale, b: Sale) => (a.date < b.date ? 1 : -1);

export default async function SoldPricesPage({ searchParams }: { searchParams: SP }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  // What is being looked at: a street, a postcode or a postcode sector.
  let title = ''; let all: Sale[] = []; let samplePc: string | null = null;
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
    if (out && inn) { const raw = await getSectorRaw(out, inn[0]); all = raw ? toSales(raw) : []; title = `${out} ${inn[0]} area`; samplePc = null; }
  }
  all.sort(sortNew);
  if (!samplePc && all[0]) samplePc = all[0].pc;

  const y = searchParams.y === '5' ? 5 : searchParams.y === 'all' ? 0 : 2;
  const t = searchParams.t && searchParams.t in PROPERTY_TYPES ? searchParams.t : '';
  const cut = new Date(); cut.setFullYear(cut.getFullYear() - (y || 100));
  const iso = cut.toISOString().slice(0, 10);
  const rows = all.filter((s) => s.date.slice(0, 10) >= iso && (!t || s.type === t));
  const sum = summarise(rows);

  let trend: { change: number | null; name: string } | null = null;
  if (samplePc && rows.length) {
    const info = await lookupPostcode(samplePc);
    if (info?.laCode) { const { data: h } = await supabase.from('hpi_latest').select('name, change_12m').eq('code', info.laCode).maybeSingle(); if (h) trend = { change: h.change_12m, name: h.name }; }
  }

  // Near the agent's own live listings: sales this year in each home's postcode sector.
  const { data: props } = await supabase.from('properties').select('id, address_line_1, town, postcode').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer', 'sstc']).not('postcode', 'is', null).limit(60);
  const seen = new Set<string>(); const near: { label: string; sec: string; n: number }[] = [];
  const yearAgo = new Date(); yearAgo.setFullYear(yearAgo.getFullYear() - 1); const yIso = yearAgo.toISOString().slice(0, 10);
  for (const p of (props || []) as any[]) {
    const sec = sectorOf(p.postcode); if (!sec || seen.has(sec) || near.length >= 5) continue; seen.add(sec);
    const [out, inn] = sec.split(' '); const raw = await getSectorRaw(out, inn);
    near.push({ label: [p.address_line_1, p.town].filter(Boolean).join(', ') || p.postcode, sec, n: raw ? toSales(raw).filter((s) => s.date.slice(0, 10) >= yIso).length : 0 });
  }

  const qs = (over: Partial<SP>) => {
    const base: Record<string, string> = {};
    for (const k of ['pc', 'o', 'st', 'sec'] as const) if (searchParams[k]) base[k] = searchParams[k]!;
    const m = { ...base, ...(searchParams.y ? { y: searchParams.y } : {}), ...(searchParams.t ? { t: searchParams.t } : {}), ...over } as Record<string, string | undefined>;
    return '/dashboard/sold-prices?' + Object.entries(m).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join('&');
  };
  const Chip = ({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) => <Link href={href} className={`hv-chip ${on ? 'on' : ''}`}>{children}</Link>;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="hv-sold mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Sold prices</h1>
        <p className="mb-4 text-sm text-slate-500">HM Land Registry sales, searchable by street, postcode or address. Sold prices only: no valuations.</p>
        <div className="print:hidden" style={{ maxWidth: 760 }}><SoldSearch /></div>

        {!title ? (
          <p className="mt-6 text-sm text-slate-600">Start typing a street with a town or postcode (for example <i>Alder Road Didsbury</i>), or a full postcode, and pick from the list.</p>
        ) : (
          <>
            <div className="hv-chips print:hidden">
              <Chip href={qs({ y: undefined })} on={y === 2}>Last 2 years</Chip>
              <Chip href={qs({ y: '5' })} on={y === 5}>Last 5 years</Chip>
              <Chip href={qs({ y: 'all' })} on={y === 0}>All</Chip>
              <span className="hv-chip-gap" />
              <Chip href={qs({ t: undefined })} on={!t}>All types</Chip>
              {Object.entries(PROPERTY_TYPES).filter(([k]) => k !== 'O').map(([k, v]) => <Chip key={k} href={qs({ t: k })} on={t === k}>{v}</Chip>)}
            </div>
            <div className="hv-sold-grid">
              <div className="hv-widget" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="hv-sold-head"><b>{title}</b><span>{rows.length} sale{rows.length === 1 ? '' : 's'} · newest first</span></div>
                {rows.length === 0 && <p className="hv-muted" style={{ padding: 22 }}>No sales match. Try a longer period or all types.</p>}
                {rows.slice(0, 150).map((s, i) => {
                  const d = s.prevPrice ? s.price - s.prevPrice : null;
                  return (
                    <div key={i} className="hv-sold-row">
                      <b>{gbp(s.price)}</b>
                      <span><Link href={`/dashboard/sold-prices/home/${pcSlug(s.pc)}/${addrSlug(s)}`} className="hv-link" style={{ fontWeight: 600 }}>{soldAddress({ ...s, locality: '', town: '' })}</Link><small>{s.pc} · {niceDate(s.date)}</small></span>
                      <span className="hv-muted" style={{ marginTop: 0 }}>{PROPERTY_TYPES[s.type] || s.type}{s.isNew ? ' · new build' : ''}</span>
                      <span style={{ color: d == null ? '#8E8E93' : d >= 0 ? '#248A3D' : '#C4271C', fontWeight: 600 }}>{d == null ? 'First sale on record' : `${d >= 0 ? '+' : '-'}${gbp(Math.abs(d))}`}{d != null && <small style={{ display: 'inline', marginLeft: 6, fontWeight: 400, color: '#8E8E93' }}>since last sale</small>}</span>
                    </div>
                  );
                })}
                {rows.length > 150 && <p className="hv-muted" style={{ padding: '12px 22px' }}>Showing the newest 150. Narrow the period or type to see the rest.</p>}
              </div>
              <div>
                <div className="hv-widget">
                  <div className="hv-eyebrow">{title}</div>
                  {sum.median != null ? (<>
                    <div className="hv-big-text" style={{ fontSize: '2rem' }}>{gbp(sum.median)}</div>
                    <div className="hv-muted">middle sold price · <b>{sum.count}</b> sale{sum.count === 1 ? '' : 's'}</div>
                    <div className="hv-muted">Range <b>{gbpShort(sum.min!)}</b> to <b>{gbpShort(sum.max!)}</b></div>
                    {trend?.change != null && <div className="hv-muted">{trend.name} average prices {trend.change >= 0 ? 'up' : 'down'} <b>{Math.abs(trend.change).toFixed(1)}%</b> in 12 months</div>}
                  </>) : <p className="hv-muted">Nothing to summarise yet.</p>}
                  <div style={{ marginTop: 14 }} className="print:hidden"><PrintButton /></div>
                </div>
                {near.length > 0 && (
                  <div className="hv-widget print:hidden" style={{ marginTop: 16 }}>
                    <div className="hv-eyebrow">Near your listings</div>
                    {near.map((n) => <Link key={n.sec} href={`/dashboard/sold-prices?sec=${encodeURIComponent(n.sec)}`} className="hv-sold-near"><span><b>{n.label}</b><small>{n.n} sold in {n.sec} in the last year</small></span><em>View</em></Link>)}
                  </div>
                )}
              </div>
            </div>
            <p className="hv-muted" style={{ fontSize: 12, marginTop: 12 }}>Sold prices are HM Land Registry records, shown as published. This is not a valuation. Condition, size and position change what a home sells for.</p>
          </>
        )}
      </main>
    </div>
  );
}
