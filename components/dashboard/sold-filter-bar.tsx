'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { PROPERTY_TYPES } from '@/lib/sold-utils';

const KEEP = ['pc', 'o', 'st', 'sec'];
/** Same filters as the public sold prices page, applied to the agent's results. */
export function SoldFilterBar() {
  const router = useRouter();
  const sp = useSearchParams();
  const push = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString()); mut(p); p.delete('page');
    router.push(`/dashboard/sold-prices?${p.toString()}`);
  };
  const set = (p: URLSearchParams, k: string, v: string) => (v ? p.set(k, v) : p.delete(k));
  const types = (sp.get('types') || '').split(',').filter(Boolean);
  const toggle = (t: string) => push((p) => set(p, 'types', (types.includes(t) ? types.filter((x) => x !== t) : [...types, t]).join(',')));
  const years = Array.from({ length: new Date().getFullYear() - 1994 }, (_, i) => new Date().getFullYear() - i);
  const Sel = ({ k, label, children }: { k: string; label: string; children: React.ReactNode }) => <select aria-label={label} value={sp.get(k) || ''} onChange={(e) => push((p) => set(p, k, e.target.value))} className="hv-sel">{children}</select>;
  const active = Array.from(sp.keys()).some((k) => !KEEP.includes(k) && k !== 'page');
  return (
    <div className="hv-chips print:hidden">
      {Object.entries(PROPERTY_TYPES).map(([k, v]) => <button key={k} type="button" onClick={() => toggle(k)} className={`hv-chip ${types.includes(k) ? 'on' : ''}`}>{v}</button>)}
      <Sel k="min" label="Minimum price"><option value="">Min price</option>{[50000, 100000, 150000, 200000, 300000, 400000, 500000, 750000, 1000000].map((n) => <option key={n} value={n}>£{n.toLocaleString()}</option>)}</Sel>
      <Sel k="max" label="Maximum price"><option value="">Max price</option>{[100000, 150000, 200000, 300000, 400000, 500000, 750000, 1000000, 2000000].map((n) => <option key={n} value={n}>£{n.toLocaleString()}</option>)}</Sel>
      <Sel k="from" label="Sold from"><option value="">Sold from</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</Sel>
      <Sel k="to" label="Sold to"><option value="">Sold to</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</Sel>
      <Sel k="tenure" label="Tenure"><option value="">Any tenure</option><option value="freehold">Freehold</option><option value="leasehold">Leasehold</option></Sel>
      <Sel k="new" label="New build"><option value="">New and existing</option><option value="1">New build only</option><option value="0">Existing homes only</option></Sel>
      <Sel k="sort" label="Sort"><option value="">Most recent</option><option value="date_asc">Oldest</option><option value="price_desc">Price: high to low</option><option value="price_asc">Price: low to high</option></Sel>
      {active && <button type="button" className="hv-chip" onClick={() => push((p) => { for (const k of Array.from(p.keys())) if (!KEEP.includes(k)) p.delete(k); })}>Clear filters</button>}
    </div>
  );
}
