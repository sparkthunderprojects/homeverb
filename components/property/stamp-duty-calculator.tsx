'use client';

import { useState } from 'react';
import { formatMoney, stampDuty } from '@/lib/property-utils';

export function StampDutyCalculator() {
  const [price, setPrice] = useState(350000);
  const [ftb, setFtb] = useState(false);
  const [extra, setExtra] = useState(false);
  const tax = stampDuty(price, { firstTime: ftb, additional: extra });
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <label className="text-xs font-medium text-slate-600">Purchase price
        <input type="number" min={0} value={price} onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600" />
      </label>
      <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-700">
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={ftb} onChange={(e) => setFtb(e.target.checked)} className="accent-teal-700" /> First-time buyer</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} className="accent-teal-700" /> Additional property</label>
      </div>
      <div className="mt-5 rounded-lg bg-slate-50 p-4">
        <p className="text-xs text-slate-500">Stamp duty to pay</p>
        <p className="text-3xl font-bold text-slate-900">{formatMoney(tax)}</p>
        <p className="text-xs text-slate-500">{price ? ((tax / price) * 100).toFixed(1) : '0.0'}% of the price</p>
      </div>
      <p className="mt-3 text-[11px] leading-snug text-slate-400">Estimate only, based on England rates from April 2025. Check current rates and your own circumstances before you buy.</p>
    </div>
  );
}
