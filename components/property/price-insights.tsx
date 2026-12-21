import Link from 'next/link';
import { gbp, niceDate } from '@/lib/sold-utils';
import { daysSince, formatMoney } from '@/lib/property-utils';
import type { Insights } from '@/lib/insights';

/** Asking price vs recent sold prices nearby, plus time on market and reductions. */
export function PriceInsights({ p, ins }: { p: { price: number | null; listing_type: string; previous_price: number | null; reduced_at: string | null; created_at: string | null; property_type: string | null }; ins: Insights | null }) {
  const days = daysSince(p.created_at);
  const reduced = p.previous_price && p.price && p.previous_price > p.price ? p.previous_price - p.price : null;
  const isSale = p.listing_type === 'sale';
  if (!ins && !days && !reduced) return null;

  const d = ins?.diffPct;
  const verdict = d == null ? null : Math.abs(d) < 3 ? 'in line with' : d > 0 ? `${Math.round(d)}% above` : `${Math.round(-d)}% below`;
  const tone = d == null ? '' : Math.abs(d) < 3 ? 'text-slate-900' : d > 0 ? 'text-amber-700' : 'text-emerald-700';
  const kind = ins?.basis === 'type' ? (p.property_type || 'similar').toLowerCase() : 'all';

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">Price check</h2>
      {ins && isSale && ins.median && verdict && (
        <p className="mt-2 text-sm text-slate-700">
          The asking price is <span className={`font-semibold ${tone}`}>{verdict}</span> the median sold price of{' '}
          <span className="font-semibold text-slate-900">{gbp(ins.median)}</span> for {kind === 'all' ? 'homes' : `${kind} homes`} in {ins.sector} ({ins.count.toLocaleString()} sales, {ins.fromYear} to {ins.toYear}).
        </p>
      )}
      {ins && !isSale && <p className="mt-2 text-sm text-slate-600">Sold-price comparisons apply to homes for sale.</p>}
      <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
        {days != null && <li>Listed {days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} ago`} on Homeverb.</li>}
        {reduced && <li>Reduced by {formatMoney(reduced)}{p.previous_price ? ` (${Math.round((reduced / p.previous_price) * 100)}%)` : ''} from {formatMoney(p.previous_price!)}.</li>}
      </ul>
      {ins && ins.history.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-slate-900">Previous sales at this address</h3>
          <ul className="mt-1.5 divide-y divide-slate-100 text-sm">
            {ins.history.map((h, i) => (
              <li key={i} className="flex justify-between py-1.5"><span className="text-slate-600">{niceDate(h.date)}</span><span className="font-semibold text-slate-900">{gbp(h.price)}</span></li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Sold prices cover the whole postcode sector and ignore condition, size and garden, so use this as a starting point for your own offer, not a valuation.{' '}
        {ins && <Link href={`/sold-prices?q=${encodeURIComponent(ins.sector)}`} className="font-medium text-teal-700 hover:underline">See every sale in {ins.sector}</Link>}
      </p>
    </section>
  );
}
