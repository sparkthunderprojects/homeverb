'use client';
import { useState } from 'react';
import Link from 'next/link';
import { SlideOut } from '@/components/agents/slide-out';
import { gbp, niceDate, PROPERTY_TYPES } from '@/lib/sold-utils';

type Peek = { address: string; type: string; tenure: string; out: string; street: string; sales: { price: number; date: string; isNew: boolean }[]; streetMedian: number | null; streetCount: number; sameMedian: number | null; sameCount: number };
const mon = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** An address link that opens a quick sold-price history in a slide-out. Ctrl or Cmd click still opens the full page. */
export function SoldPeekLink({ pc, addr, label, streetHref }: { pc: string; addr: string; label: string; streetHref?: string }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Peek | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'err'>('idle');
  const href = `/dashboard/sold-prices/home/${pc}/${addr}`;
  const go = async (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault(); setOpen(true); setData(null); setState('loading');
    try { const r = await fetch(`/api/agent/sold-peek?pc=${pc}&addr=${encodeURIComponent(addr)}`); if (!r.ok) throw new Error(); setData(await r.json()); setState('idle'); } catch { setState('err'); }
  };
  const W = 548, H = 150;
  const chart = (() => {
    if (!data || data.sales.length < 2) return null;
    const pts = [...data.sales].reverse().map((s) => ({ t: new Date(s.date + 'T00:00:00Z').getTime(), p: s.price }));
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1; const lo = Math.min(...pts.map((p) => p.p)) * 0.9, hi = Math.max(...pts.map((p) => p.p)) * 1.05;
    const x = (t: number) => 30 + ((t - t0) / Math.max(1, t1 - t0)) * (W - 60), y = (p: number) => 15 + (1 - (p - lo) / Math.max(1, hi - lo)) * (H - 45);
    return <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%' }} role="img" aria-label="Sold price over time"><polyline points={pts.map((p) => `${x(p.t)},${y(p.p)}`).join(' ')} fill="none" stroke="#007AFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{pts.map((p, i) => <g key={i}><circle cx={x(p.t)} cy={y(p.p)} r="6" fill="#007AFF" stroke="#fff" strokeWidth="2.5" /><text x={x(p.t)} y={H - 8} textAnchor={i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'} fontSize="12" fill="#8e8e93">{new Date(p.t).getUTCFullYear()}</text></g>)}</svg>;
  })();
  return (
    <>
      <Link href={href} onClick={go} className="hv-link" style={{ fontWeight: 600 }}>{label}</Link>
      <SlideOut open={open} onClose={() => setOpen(false)} title={data?.address.split(',')[0] || label} subtitle={data ? `${data.address.split(',').slice(1).join(',').trim()} · ${PROPERTY_TYPES[data.type] || ''} · ${data.tenure === 'F' ? 'Freehold' : data.tenure === 'L' ? 'Leasehold' : ''}` : ''}
        footer={<><Link href={href} className="hv-btn-blue">Open full history</Link><button type="button" className="hv-btn-soft" onClick={() => window.print()}>Print</button>{streetHref && <Link href={streetHref} className="hv-link" style={{ marginLeft: 'auto' }}>All sales on this street</Link>}</>}>
        {state === 'loading' && <p className="hv-muted">Loading...</p>}
        {state === 'err' && <p className="hv-muted">Could not load this home. Try again, or open the full history.</p>}
        {data && (<>
          <div className="hv-so-stats"><div className="hv-so-stat"><small>Last price</small><b>{gbp(data.sales[0].price)}</b></div><div className="hv-so-stat"><small>Sales on record</small><b>{data.sales.length}</b></div><div className="hv-so-stat"><small>Last sold</small><b style={{ fontSize: 16 }}>{niceDate(data.sales[0].date)}</b></div></div>
          <div className="hv-so-sec">Every sale at this address</div>
          {chart}
          <div className="hv-so-kv" style={{ marginTop: 8 }}>{data.sales.map((s, i) => { const prev = data.sales[i + 1]; const d = prev ? s.price - prev.price : null; return [<span key={`a${i}`}>{mon(s.date)}</span>, <b key={`b${i}`}>{gbp(s.price)} {d == null ? <span style={{ color: '#8e8e93', fontWeight: 500, fontSize: 13 }}>first on record</span> : <span style={{ color: d >= 0 ? '#248A3D' : '#C4271C', fontWeight: 600, fontSize: 13 }}>{d >= 0 ? '+' : '-'}{gbp(Math.abs(d))}</span>}</b>]; })}</div>
          {data.street && data.streetMedian != null && (<><div className="hv-so-sec">{data.street}, last 5 years</div><div className="hv-so-note">Middle sold price <b>{gbp(data.streetMedian)}</b> · {data.streetCount} sales{data.sameMedian != null && data.sameCount > 0 ? <> · same type <b>{gbp(data.sameMedian)}</b></> : null}</div></>)}
          <p className="hv-muted" style={{ fontSize: 12, marginTop: 14 }}>This is not a valuation. Source: HM Land Registry data, Open Government Licence v3.0.</p>
        </>)}
      </SlideOut>
    </>
  );
}
