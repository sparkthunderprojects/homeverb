import type { ReactNode } from 'react';

type Series = { d: string; n: number }[];
export type VendorReportData = {
  days: number;
  property: { title: string | null; address: string; price: number | null; listing_type: string; status: string; bedrooms: number | null; listed_days: number };
  agency: { name: string; branch: string | null; phone: string | null; logo: string | null };
  views: number; enquiries: number; viewings: number; offers: number; saves: number; series: Series; area_avg_views: number | null; generated_at: string;
};

const gbp = (n: number | null) => (n == null ? '' : `£${n.toLocaleString('en-GB')}`);

function ViewsChart({ series }: { series: Series }) {
  const max = Math.max(1, ...series.map((s) => s.n));
  const w = 640, h = 140, bw = w / Math.max(series.length, 1);
  return (
    <svg viewBox={`0 0 ${w} ${h + 18}`} className="w-full" role="img" aria-label="Views of this listing each day">
      {series.map((s, i) => {
        const bh = Math.round((s.n / max) * h);
        return <rect key={s.d} x={i * bw + 1} y={h - bh} width={Math.max(bw - 2, 1)} height={bh} fill="#124E50" opacity={s.n ? 1 : 0.15} rx={1}><title>{`${s.d}: ${s.n} view${s.n === 1 ? '' : 's'}`}</title></rect>;
      })}
      <line x1={0} y1={h + 0.5} x2={w} y2={h + 0.5} stroke="#cbd5e1" />
      {series.length > 1 && <>
        <text x={0} y={h + 14} fontSize={10} fill="#64748b">{new Date(series[0].d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</text>
        <text x={w} y={h + 14} fontSize={10} fill="#64748b" textAnchor="end">{new Date(series[series.length - 1].d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</text>
      </>}
    </svg>
  );
}

const Fig = ({ n, label }: { n: number; label: string }) => (
  <div className="border-t border-slate-300 pt-2"><p className="text-3xl font-semibold tabular-nums text-slate-900">{n}</p><p className="text-sm text-slate-600">{label}</p></div>
);

/** One page for a seller: how their home is doing. Shared by the agent's preview and the seller's private link. */
export function VendorReport({ r, children }: { r: VendorReportData; children?: ReactNode }) {
  const p = r.property;
  const rent = p.listing_type === 'rent';
  return (
    <article className="mx-auto max-w-3xl bg-white p-6 sm:p-10">
      <header className="flex items-start justify-between gap-4 border-b border-slate-300 pb-5">
        <div>
          <p className="text-sm text-slate-500">Marketing report</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">{p.address}</h1>
          <p className="mt-1 text-sm text-slate-600">{[rent ? `${gbp(p.price)} per month` : gbp(p.price), p.bedrooms ? `${p.bedrooms} bedrooms` : null, `on the market ${p.listed_days} day${p.listed_days === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="shrink-0 text-right text-sm">
          {r.agency.logo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.agency.logo} alt="" className="ml-auto mb-1 h-10 w-auto object-contain" />}
          <p className="font-semibold text-slate-900">{r.agency.name}</p>
          {r.agency.branch && <p className="text-slate-500">{r.agency.branch}</p>}
          {r.agency.phone && <p className="text-slate-500">{r.agency.phone}</p>}
        </div>
      </header>

      <section className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">The last {r.days} days</h2>
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-5">
          <Fig n={r.views} label="Views on Homeverb" />
          <Fig n={r.saves} label="People saved it" />
          <Fig n={r.enquiries} label="Enquiries" />
          <Fig n={r.viewings} label="Viewings" />
          {!rent && <Fig n={r.offers} label="Offers" />}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">Views each day</h2>
        <div className="mt-3"><ViewsChart series={r.series} /></div>
        {r.area_avg_views != null && (
          <p className="mt-3 text-sm text-slate-700">Other {rent ? 'rental' : 'sale'} listings in the same town averaged {r.area_avg_views} views over the same period, so this home is getting {r.views >= r.area_avg_views ? 'at least as much' : 'less'} attention than a typical one.</p>
        )}
        <p className="mt-2 text-xs text-slate-500">Views are counted on Homeverb only. Your home may also be advertised elsewhere, so this is part of the picture.</p>
      </section>
      {children}
      <footer className="mt-10 border-t border-slate-200 pt-3 text-xs text-slate-400">Produced by {r.agency.name} using Homeverb · {new Date(r.generated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</footer>
    </article>
  );
}
