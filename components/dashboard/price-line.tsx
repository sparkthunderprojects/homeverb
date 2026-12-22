/** Two asking-price averages on one line, so the gap is the picture. */
export function PriceLine({ mine, market }: { mine: number; market: number }) {
  const lo = Math.min(mine, market), hi = Math.max(mine, market);
  const pad = Math.max((hi - lo) * 0.6, hi * 0.04);
  const a = lo - pad, b = hi + pad;
  const x = (v: number) => 8 + ((v - a) / (b - a)) * 284;
  return (
    <svg viewBox="0 0 300 44" className="mt-3 w-full" role="img" aria-label="Your average asking price against the market average">
      <line x1="8" x2="292" y1="22" y2="22" stroke="var(--ag-rule)" strokeWidth="2" />
      <line x1={x(mine)} x2={x(market)} y1="22" y2="22" stroke="var(--ag-ink)" strokeWidth="2" />
      <circle cx={x(market)} cy="22" r="5" fill="var(--ag-paper)" stroke="var(--ag-ink)" strokeWidth="2" />
      <circle cx={x(mine)} cy="22" r="6" fill="var(--ag-action)" />
      <text x={x(mine)} y="10" textAnchor="middle" fontSize="11" fill="var(--ag-ink)" fontWeight="600">You</text>
      <text x={x(market)} y="40" textAnchor="middle" fontSize="11" fill="var(--ag-muted)">Others</text>
    </svg>
  );
}
