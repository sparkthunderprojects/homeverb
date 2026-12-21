import { gbpShort } from '@/lib/sold-utils';

/** Simple server-rendered bar chart of median price by year. */
export function YearBars({ data }: { data: { year: number; count: number; median: number }[] }) {
  if (data.length < 2) return null;
  const step = Math.ceil(data.length / 14);
  const rows = data.filter((_, i) => (data.length - 1 - i) % step === 0);
  const max = Math.max(...rows.map((r) => r.median));
  return (
    <div>
      <div className="flex h-40 items-end gap-1.5" role="img" aria-label="Median sold price by year">
        {rows.map((r) => (
          <div key={r.year} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            <span className="mb-1 text-[10px] font-semibold text-slate-600">{gbpShort(r.median)}</span>
            <div className="w-full rounded-t bg-teal-600 transition group-hover:bg-[#124E50]" style={{ height: `${Math.max(6, (r.median / max) * 100)}%` }} title={`${r.year}: ${r.count} sales`} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">
        {rows.map((r) => (
          <span key={r.year} className="min-w-0 flex-1 text-center text-[10px] text-slate-500">{r.year}</span>
        ))}
      </div>
    </div>
  );
}
