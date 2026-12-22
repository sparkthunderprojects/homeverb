'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Pt = { day: string; views: number; enquiries: number };

export function PerfChart({ initial }: { initial: Pt[] }) {
  const [range, setRange] = useState(30);
  const [data, setData] = useState<Pt[]>(initial);
  const [busy, setBusy] = useState(false);

  const pick = async (n: number) => {
    setRange(n);
    if (n === 30) return setData(initial);
    setBusy(true);
    const { data: rows } = await createSupabaseBrowserClient().rpc('agent_daily_stats', { p_days: n });
    setBusy(false);
    if (rows) setData((rows as any[]).map((r) => ({ day: r.day, views: Number(r.views), enquiries: Number(r.enquiries) })));
  };

  const W = 640, H = 200, P = 8;
  const maxV = Math.max(1, ...data.map((d) => d.views));
  const maxE = Math.max(1, ...data.map((d) => d.enquiries));
  const x = (i: number) => P + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (W - 2 * P));
  const yV = (v: number) => H - P - (v / maxV) * (H - 2 * P);
  const yE = (v: number) => H - P - (v / maxE) * (H - 2 * P);
  const vPts = data.map((d, i) => `${x(i).toFixed(1)},${yV(d.views).toFixed(1)}`);
  const ePts = data.map((d, i) => `${x(i).toFixed(1)},${yE(d.enquiries).toFixed(1)}`);
  const area = vPts.length ? `M${x(0)},${H - P} L${vPts.join(' L')} L${x(data.length - 1)},${H - P} Z` : '';
  const tv = data.reduce((n, d) => n + d.views, 0);
  const te = data.reduce((n, d) => n + d.enquiries, 0);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-lg font-semibold text-slate-900">Performance</h2>
          <p className="text-xs text-slate-500"><span className="font-semibold text-[#124E50]">{tv.toLocaleString()}</span> views · <span className="font-semibold text-[#B8944E]">{te.toLocaleString()}</span> enquiries in the last {range} days</p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-xs font-semibold" role="group" aria-label="Date range">
          {[7, 30, 90].map((n) => (
            <button key={n} type="button" onClick={() => pick(n)} aria-pressed={range === n} className={`rounded-md px-2.5 py-1 ${range === n ? 'bg-[#124E50] text-white' : 'text-slate-500'}`}>{n}d</button>
          ))}
        </div>
      </div>
      <div className={`mt-4 ${busy ? 'opacity-50' : ''}`}>
        {tv + te === 0 ? (
          <p className="flex h-[200px] items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">No views or enquiries in this period yet.</p>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full" role="img" aria-label={`Views and enquiries per day, last ${range} days`} preserveAspectRatio="none">
            <path d={area} fill="#124E50" fillOpacity="0.12" />
            <polyline points={vPts.join(' ')} fill="none" stroke="#124E50" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <polyline points={ePts.join(' ')} fill="none" stroke="#B8944E" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        <div className="mt-1 flex justify-between text-[11px] text-slate-400">
          <span>{data[0] ? new Date(data[0].day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}</span>
          <span className="flex gap-3"><span className="text-[#124E50]">— Views</span><span className="text-[#B8944E]">- - Enquiries</span></span>
          <span>Today</span>
        </div>
      </div>
    </section>
  );
}
