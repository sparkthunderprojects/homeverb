'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Pt = { day: string; views: number; enquiries: number };
const nice = (n: number) => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(n, 1)))); const m = n / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };

/** Daily views as bars; each enquiry is a mark on the day it arrived. */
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
    if (rows) setData((rows as any[]).map((r) => ({ day: String(r.day), views: Number(r.views), enquiries: Number(r.enquiries) })));
  };

  const W = 720, H = 190, L = 34, B = 20, T = 8;
  const top = nice(Math.max(1, ...data.map((d) => d.views)));
  const bw = (W - L) / Math.max(data.length, 1);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const tv = data.reduce((n, d) => n + d.views, 0);
  const te = data.reduce((n, d) => n + d.enquiries, 0);
  const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  return (
    <section aria-label="Views and enquiries">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-2 ag-rule">
        <h2 className="ag-display text-xl font-semibold text-slate-900">Views and enquiries</h2>
        <div className="flex gap-4 text-sm" role="group" aria-label="Period">
          {[7, 30, 90].map((n) => (
            <button key={n} type="button" onClick={() => pick(n)} aria-pressed={range === n}
              className={`pb-0.5 ${range === n ? 'border-b-2 font-semibold text-slate-900' : 'text-slate-500'}`} style={{ borderColor: range === n ? 'var(--ag-action)' : 'transparent' }}>{n} days</button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-600"><b className="text-slate-900">{tv.toLocaleString()}</b> views and <b className="text-slate-900">{te.toLocaleString()}</b> enquiries in the last {range} days.</p>
      <div className={busy ? 'opacity-50' : ''}>
        {tv + te === 0 ? <p className="py-10 text-sm text-slate-500">Nothing yet in this period. Views appear as soon as buyers open your listings.</p> : (
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-48 w-full" role="img" aria-label={`Daily views, last ${range} days, with enquiries marked`}>
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line x1={L} x2={W} y1={y(top * f)} y2={y(top * f)} stroke="var(--ag-rule)" strokeWidth="1" />
                <text x={L - 6} y={y(top * f) + 4} textAnchor="end" fontSize="11" fill="var(--ag-faint)">{Math.round(top * f)}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const x = L + i * bw;
              const w = Math.max(1.5, bw - (range === 90 ? 0.8 : 2));
              return (
                <g key={d.day}>
                  <rect x={x} y={y(d.views)} width={w} height={Math.max(0, H - B - y(d.views))} fill="var(--ag-ink)" opacity="0.78"><title>{`${fmt(d.day)}: ${d.views} views, ${d.enquiries} enquiries`}</title></rect>
                  {d.enquiries > 0 && <rect x={x} y={H - B + 4} width={w} height={6} fill="var(--ag-alert)" />}
                </g>
              );
            })}
            <text x={L} y={H - 1} fontSize="11" fill="var(--ag-faint)">{data[0] ? fmt(data[0].day) : ''}</text>
            <text x={W} y={H - 1} fontSize="11" textAnchor="end" fill="var(--ag-faint)">Today</text>
          </svg>
        )}
        <p className="mt-1 text-xs text-slate-500">Dark bars are views. Red marks under a day are enquiries.</p>
      </div>
    </section>
  );
}
