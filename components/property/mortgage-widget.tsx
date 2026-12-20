'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatMoney, monthlyPayment, stampDuty } from '@/lib/property-utils';

export function MortgageCalculator({ initialPrice, compact = false }: { initialPrice: number; compact?: boolean }) {
  const [price, setPrice] = useState(initialPrice);
  const [depositPct, setDepositPct] = useState(10);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(25);
  const [ftb, setFtb] = useState(false);
  const [extra, setExtra] = useState(false);

  const deposit = Math.round((price * depositPct) / 100);
  const loan = Math.max(0, price - deposit);
  const monthly = Math.round(monthlyPayment(loan, rate, years));
  const total = monthly * years * 12;
  const sdlt = stampDuty(price, { firstTime: ftb, additional: extra });

  const field = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-base font-semibold text-slate-900">Mortgage calculator</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="col-span-2 text-xs font-medium text-slate-600">Property price
          <input type="number" min={0} className={field} value={price} onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))} />
        </label>
        <label className="text-xs font-medium text-slate-600">Deposit ({depositPct}%)
          <input type="range" min={5} max={60} value={depositPct} onChange={(e) => setDepositPct(Number(e.target.value))} className="mt-2 w-full accent-teal-700" />
          <span className="text-[11px] text-slate-500">{formatMoney(deposit)}</span>
        </label>
        <label className="text-xs font-medium text-slate-600">Interest rate (%)
          <input type="number" step="0.1" min={0} max={20} className={field} value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} />
        </label>
        <label className="col-span-2 text-xs font-medium text-slate-600">Term: {years} years
          <input type="range" min={5} max={40} value={years} onChange={(e) => setYears(Number(e.target.value))} className="mt-1 w-full accent-teal-700" />
        </label>
      </div>
      <div className="mt-4 rounded-lg bg-slate-50 p-4">
        <p className="text-xs text-slate-500">Estimated monthly payment</p>
        <p className="text-3xl font-bold text-slate-900">{formatMoney(monthly)}<span className="text-sm font-medium text-slate-500"> /mo</span></p>
        <dl className="mt-2 space-y-1 text-xs text-slate-600">
          <div className="flex justify-between"><dt>Loan amount</dt><dd className="font-medium">{formatMoney(loan)}</dd></div>
          <div className="flex justify-between"><dt>Total repaid over {years} years</dt><dd className="font-medium">{formatMoney(total)}</dd></div>
          <div className="flex justify-between"><dt>Stamp duty (England)</dt><dd className="font-medium">{formatMoney(sdlt)}</dd></div>
        </dl>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={ftb} onChange={(e) => setFtb(e.target.checked)} className="accent-teal-700" /> First-time buyer</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} className="accent-teal-700" /> Additional property</label>
      </div>
      <p className="mt-3 text-[11px] leading-snug text-slate-400">Illustrative repayment figures only, not mortgage advice or an offer. Stamp duty uses England rates and can change.</p>
      {compact && <Link href={`/mortgage-calculator?price=${price}`} className="mt-2 block text-xs font-semibold text-teal-700 hover:underline">Open full calculator</Link>}
    </div>
  );
}
