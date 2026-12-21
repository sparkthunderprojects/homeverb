import Link from 'next/link';
import { YearBars } from '@/components/sold/year-bars';
import { PROPERTY_TYPES, gbp, niceDate } from '@/lib/sold-utils';
import type { Summary } from '@/lib/sold-store';

export function SummaryAside({ summary, location }: { summary: Summary; location?: string }) {
  return (
    <aside className="space-y-4">
      {summary.count > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900">Price summary</h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-slate-500">Median price</dt><dd className="text-lg font-bold text-slate-900">{gbp(summary.median)}</dd></div>
            <div><dt className="text-xs text-slate-500">Average price</dt><dd className="text-lg font-bold text-slate-900">{gbp(summary.average)}</dd></div>
            <div><dt className="text-xs text-slate-500">Lowest</dt><dd className="font-semibold text-slate-800">{gbp(summary.min)}</dd></div>
            <div><dt className="text-xs text-slate-500">Highest</dt><dd className="font-semibold text-slate-800">{gbp(summary.max)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-slate-500">{summary.count.toLocaleString()} sales{summary.latest ? `, latest ${niceDate(summary.latest)}` : ''}</p>
          {summary.by_type.length > 0 && (
            <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-sm">
              {summary.by_type.map((t) => (
                <li key={t.type} className="flex justify-between"><span className="text-slate-600">{PROPERTY_TYPES[t.type]}</span><span className="font-semibold text-slate-900">{gbp(t.median)}</span></li>
              ))}
            </ul>
          )}
        </div>
      )}
      {summary.by_year.length > 1 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="mb-3 font-semibold text-slate-900">Median price by year</h3>
          <YearBars data={summary.by_year} />
        </div>
      )}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="font-semibold text-slate-900">On the market now</h3>
        <p className="mt-1 text-sm text-slate-500">See what&apos;s for sale in this area today.</p>
        <Link href={`/properties${location ? `?location=${encodeURIComponent(location)}` : ''}`} className="mt-3 block rounded-lg bg-[#124E50] px-3 py-2 text-center text-sm font-semibold text-white hover:opacity-90">Homes for sale</Link>
      </div>
    </aside>
  );
}
