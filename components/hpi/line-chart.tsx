export type Series = { label: string; color: string; points: { t: number; y: number }[] };

function niceStep(range: number, ticks: number) {
  const raw = range / ticks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
}
const short = (n: number) => (n >= 1_000_000 ? `£${(n / 1_000_000).toFixed(1)}m` : n >= 1000 ? `£${Math.round(n / 1000)}k` : `£${n}`);

/** Server-rendered SVG line chart. */
export function LineChart({ series, height = 280 }: { series: Series[]; height?: number }) {
  const W = 800, H = height, L = 52, R = 14, T = 14, B = 26;
  const pts = series.flatMap((s) => s.points);
  if (pts.length < 2) return null;
  const tmin = Math.min(...pts.map((p) => p.t)), tmax = Math.max(...pts.map((p) => p.t));
  const ymaxRaw = Math.max(...pts.map((p) => p.y)), yminRaw = Math.min(...pts.map((p) => p.y));
  const step = niceStep(ymaxRaw - yminRaw || ymaxRaw, 4);
  const ymin = Math.max(0, Math.floor(yminRaw / step) * step), ymax = Math.ceil(ymaxRaw / step) * step;
  const x = (t: number) => L + ((t - tmin) / (tmax - tmin || 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - ymin) / (ymax - ymin || 1)) * (H - T - B);
  const yTicks: number[] = [];
  for (let v = ymin; v <= ymax + 1e-6; v += step) yTicks.push(v);
  const years = new Date(tmax).getUTCFullYear() - new Date(tmin).getUTCFullYear();
  const yearStep = years > 30 ? 10 : years > 14 ? 5 : years > 6 ? 2 : 1;
  const xTicks: number[] = [];
  for (let yr = Math.ceil(new Date(tmin).getUTCFullYear() / yearStep) * yearStep; yr <= new Date(tmax).getUTCFullYear(); yr += yearStep) xTicks.push(Date.UTC(yr, 0, 1));
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Average price over time">
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeWidth="1" />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#64748b">{short(v)}</text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={t} x={x(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="#64748b">{new Date(t).getUTCFullYear()}</text>
        ))}
        {series.map((s) => (
          <path key={s.label} d={s.points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.y).toFixed(1)}`).join('')} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" />
        ))}
      </svg>
      {series.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5"><span className="h-0.5 w-5 rounded" style={{ background: s.color }} />{s.label}</span>
          ))}
        </div>
      )}
    </div>
  );
}
