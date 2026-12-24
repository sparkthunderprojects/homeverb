'use client';

import { useState } from 'react';
import { buyCosts } from '@/lib/insights';
import { formatMoney } from '@/lib/property-utils';

const field = 'w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-teal-600';

/** Everything you need to pay to buy, not just the deposit. Allowances are editable. */
export function CostToBuy({ price, defaultRate }: { price: number; defaultRate?: number }) {
  const [o, setO] = useState({ depositPct: 10, firstTime: false, additional: false, rate: defaultRate ?? 5, years: 25, legal: 1800, survey: 600, moving: 700 });
  const c = buyCosts(price, o);
  const num = (k: keyof typeof o) => (e: React.ChangeEvent<HTMLInputElement>) => setO({ ...o, [k]: Number(e.target.value) || 0 });
  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">Cost to buy</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <dl className="space-y-2 text-sm">
          {[
            ['Deposit', c.deposit],
            ['Stamp duty (England rates)', c.sdlt],
            ['Legal fees', o.legal],
            ['Survey', o.survey],
            ['Moving', o.moving],
          ].map(([l, v]) => (
            <div key={l as string} className="flex justify-between border-b border-slate-100 pb-1.5"><dt className="text-slate-600">{l}</dt><dd className="font-medium text-slate-900">{formatMoney(v as number)}</dd></div>
          ))}
          <div className="flex justify-between pt-1 text-base"><dt className="font-semibold text-slate-900">Cash needed up front</dt><dd className="font-bold text-slate-900">{formatMoney(c.upfront)}</dd></div>
          <div className="flex justify-between text-base"><dt className="font-semibold text-slate-900">Monthly repayment</dt><dd className="font-bold text-teal-700">{formatMoney(c.monthly)}</dd></div>
        </dl>
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
          <label>Deposit %<input type="number" min={0} max={95} className={field} value={o.depositPct} onChange={num('depositPct')} /></label>
          <label>Rate %<input type="number" step="0.1" min={0} className={field} value={o.rate} onChange={num('rate')} /></label>
          <label>Term (years)<input type="number" min={5} max={40} className={field} value={o.years} onChange={num('years')} /></label>
          <label>Legal £<input type="number" min={0} className={field} value={o.legal} onChange={num('legal')} /></label>
          <label>Survey £<input type="number" min={0} className={field} value={o.survey} onChange={num('survey')} /></label>
          <label>Moving £<input type="number" min={0} className={field} value={o.moving} onChange={num('moving')} /></label>
          <label className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={o.firstTime} onChange={(e) => setO({ ...o, firstTime: e.target.checked })} /> First-time buyer</label>
          <label className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={o.additional} onChange={(e) => setO({ ...o, additional: e.target.checked })} /> Additional property or buy-to-let</label>
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">Fees are placeholder allowances you can edit. Stamp duty uses England bands; Scotland and Wales have different taxes. {defaultRate != null ? ' The rate starts at the Bank of England UK average for a 2-year fix with a 10% deposit; change it to match your own.' : ''} Illustration only, not advice.</p>
    </section>
  );
}
