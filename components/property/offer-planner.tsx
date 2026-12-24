'use client';

import { useState } from 'react';
import { buyCosts } from '@/lib/insights';
import { formatMoney } from '@/lib/property-utils';

/** Try an offer and see how it compares with the asking price and local sold prices, and what it costs. */
export function OfferPlanner({ asking, median, defaultRate }: { asking: number; median: number | null; defaultRate?: number }) {
  const rate = defaultRate ?? 5;
  const [offer, setOffer] = useState(asking);
  const [ftb, setFtb] = useState(false);
  const vsAsking = ((offer - asking) / asking) * 100;
  const vsMedian = median ? ((offer - median) / median) * 100 : null;
  const c = buyCosts(offer, { depositPct: 10, firstTime: ftb, additional: false, rate, years: 25, legal: 1800, survey: 600, moving: 700 });
  const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">Offer planner</h2>
      <p className="mt-1 text-sm text-slate-600">Try an offer and see how it compares. This doesn&apos;t send anything to the agent.</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-600">Your offer (£)
            <input type="number" min={0} step={1000} value={offer} onChange={(e) => setOffer(Number(e.target.value) || 0)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base font-semibold outline-none focus:border-teal-600" />
          </label>
          <input type="range" min={Math.round(asking * 0.7)} max={Math.round(asking * 1.1)} step={1000} value={Math.min(Math.max(offer, asking * 0.7), asking * 1.1)} onChange={(e) => setOffer(Number(e.target.value))} className="mt-3 w-full accent-teal-700" aria-label="Offer amount" />
          <label className="mt-2 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={ftb} onChange={(e) => setFtb(e.target.checked)} /> First-time buyer</label>
        </div>
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between border-b border-slate-100 pb-1"><dt className="text-slate-600">Against asking price</dt><dd className="font-semibold text-slate-900">{pct(vsAsking)} ({formatMoney(Math.abs(asking - offer))} {offer <= asking ? 'below' : 'above'})</dd></div>
          {vsMedian != null && <div className="flex justify-between border-b border-slate-100 pb-1"><dt className="text-slate-600">Against local median sold price</dt><dd className="font-semibold text-slate-900">{pct(vsMedian)}</dd></div>}
          <div className="flex justify-between border-b border-slate-100 pb-1"><dt className="text-slate-600">Stamp duty (England)</dt><dd className="font-semibold text-slate-900">{formatMoney(c.sdlt)}</dd></div>
          <div className="flex justify-between border-b border-slate-100 pb-1"><dt className="text-slate-600">Cash needed up front</dt><dd className="font-semibold text-slate-900">{formatMoney(c.upfront)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Monthly (10% deposit, {rate.toFixed(2).replace(/\.?0+$/, '')}%, 25 yrs)</dt><dd className="font-semibold text-teal-700">{formatMoney(c.monthly)}</dd></div>
        </dl>
      </div>
    </section>
  );
}
