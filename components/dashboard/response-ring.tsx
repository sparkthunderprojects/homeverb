export function ResponseRing({ score, label }: { score: number | null; label: string }) {
  const r = 42, c = 2 * Math.PI * r;
  const v = score == null ? 0 : Math.max(0, Math.min(100, score));
  return (
    <div className="flex items-center gap-4">
      <svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label={score == null ? 'No response score yet' : `Response score ${v} out of 100`}>
        <circle cx="52" cy="52" r={r} fill="none" stroke="currentColor" className="text-slate-200" strokeWidth="8" />
        <circle cx="52" cy="52" r={r} fill="none" stroke="#B8944E" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 52 52)" />
        <text x="52" y="58" textAnchor="middle" className="fill-slate-900 font-serif" fontSize="26" fontWeight="600">{score == null ? '—' : v}</text>
      </svg>
      <p className="text-xs leading-relaxed text-slate-500">{label}</p>
    </div>
  );
}
