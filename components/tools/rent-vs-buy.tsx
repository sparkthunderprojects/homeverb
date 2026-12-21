'use client';

import { useState } from 'react';
import { formatMoney, monthlyPayment, stampDuty } from '@/lib/property-utils';

const field = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';

export function RentVsBuy() {
  const [o, setO] = useState({ price: 300000, depositPct: 10, rate: 5, years: 25, rent: 1300, rentRise: 3, growth: 3, upkeepPct: 1, otherCosts: 3100, sellPct: 2, invest: 3, horizon: 10 });
  const set = (k: keyof typeof o) => (e: React.ChangeEvent<HTMLInputElement>) => setO({ ...o, [k]: Number(e.target.value) || 0 });

  const deposit = o.price * (o.depositPct / 100);
  const loan = o.price - deposit;
  const pay = monthlyPayment(loan, o.rate, o.years);
  const upfront = deposit + stampDuty(o.price) + o.otherCosts;
  const n = Math.min(o.horizon, o.years) * 12;
  const i = o.rate / 100 / 12;
  const balance = i === 0 ? loan - (loan / (o.years * 12)) * n : loan * Math.pow(1 + i, n) - pay * ((Math.pow(1 + i, n) - 1) / i);
  const value = o.price * Math.pow(1 + o.growth / 100, o.horizon);
  const recoverable = value * (1 - o.sellPct / 100) - balance;
  const outlay = upfront + pay * 12 * Math.min(o.horizon, o.years) + o.price * (o.upkeepPct / 100) * o.horizon;
  const lostGrowth = upfront * (Math.pow(1 + o.invest / 100, o.horizon) - 1);
  const buyNet = outlay - recoverable + lostGrowth;
  let rentTotal = 0;
  for (let y = 0; y < o.horizon; y++) rentTotal += o.rent * 12 * Math.pow(1 + o.rentRise / 100, y);
  const diff = rentTotal - buyNet;

  const inputs: [string, keyof typeof o, string?][] = [
    ['Home price (£)', 'price'], ['Deposit (%)', 'depositPct'], ['Mortgage rate (%)', 'rate', '0.1'], ['Mortgage term (years)', 'years'],
    ['Rent for a similar home (£/month)', 'rent'], ['Yearly rent rise (%)', 'rentRise', '0.1'], ['Yearly house price growth (%)', 'growth', '0.1'],
    ['Upkeep and insurance (% of price a year)', 'upkeepPct', '0.1'], ['Fees and moving (£)', 'otherCosts'], ['Selling costs (%)', 'sellPct', '0.1'],
    ['Return you could earn on the cash (%)', 'invest', '0.1'], ['Years you expect to stay', 'horizon'],
  ];
  return (
    <div>
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        {inputs.map(([l, k, step]) => (<label key={k} className="text-xs font-medium text-slate-600">{l}<input type="number" step={step || 1} min={0} className={field} value={o[k]} onChange={set(k)} /></label>))}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-xs uppercase text-slate-500">Renting for {o.horizon} years</p><p className="text-3xl font-bold text-slate-900">{formatMoney(Math.round(rentTotal))}</p><p className="text-xs text-slate-500">Rent paid, nothing recovered</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-xs uppercase text-slate-500">Buying for {o.horizon} years</p><p className="text-3xl font-bold text-slate-900">{formatMoney(Math.round(buyNet))}</p><p className="text-xs text-slate-500">Net cost after selling and repaying the mortgage</p></div>
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-5"><p className="text-xs uppercase text-teal-800">On these assumptions</p><p className="text-lg font-bold text-teal-900">{diff >= 0 ? 'Buying' : 'Renting'} costs {formatMoney(Math.abs(Math.round(diff)))} less</p><p className="text-xs text-teal-800">Monthly mortgage payment {formatMoney(Math.round(pay))}</p></div>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">The answer depends heavily on house price growth, interest rates and how long you stay, so try different numbers. It assumes a repayment mortgage and England stamp duty, and ignores tax, mortgage rate changes and the flexibility of renting. Illustration only, not advice.</p>
    </div>
  );
}
