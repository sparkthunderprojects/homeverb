/** The 360 idea: one ring of everything that happens between a buyer finding a home and a review afterwards. */
export function JourneyRing({ items, centre = 'Homeverb 360' }: { items: string[]; centre?: string }) {
  const cx = 300, cy = 300, r = 175;
  return (
    <svg viewBox="0 0 600 600" role="img" aria-label={`${centre}: ${items.join(', ')}`} className="h-auto w-full max-w-[560px]">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={r - 52} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)" />
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="30" fontWeight="600" fill="#fff">{centre.split(' ')[0]}</text>
      <text x={cx} y={cy + 30} textAnchor="middle" fontSize="34" fontWeight="700" fill="#99f6e4">{centre.split(' ')[1]}</text>
      {items.map((label, i) => {
        const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        const lx = cx + (r + 24) * Math.cos(a), ly = cy + (r + 24) * Math.sin(a);
        const c = Math.cos(a);
        const anchor = Math.abs(c) < 0.2 ? 'middle' : c > 0 ? 'start' : 'end';
        return (
          <g key={label}>
            <circle cx={x} cy={y} r="9" fill="#0d3a3c" stroke="#99f6e4" strokeWidth="2.5" />
            <text x={lx} y={ly + 5} textAnchor={anchor} fontSize="19" fontWeight="500" fill="#fff">{label}</text>
          </g>
        );
      })}
    </svg>
  );
}
