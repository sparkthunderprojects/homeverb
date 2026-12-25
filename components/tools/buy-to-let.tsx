'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatMoney, stampDuty } from '@/lib/property-utils';

const field = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';

export function BuyToLet({ initialPrice, initialRent }: { initialPrice?: number; initialRent?: number } = {}) {
  const [o, setO] = useState({ price: initialPrice || 200000, depositPct: 25, rate: 5.5, rent: initialRent || 1000, voidWeeks: 3, mgmtPct: 10, maintPct: 5, insurance: 400, other: 300, fees: 3000 });
  const set = (k: keyof typeof o) => (e: React.ChangeEvent<HTMLInputElement>) => setO({ ...o, [k]: Number(e.target.value) || 0 });
  const deposit = o.price * (o.depositPct / 100);
  const loan = o.price - deposit;
  const sdlt = stampDuty(o.price, { additional: true });
  const cashIn = deposit + sdlt + o.fees;
  const annualRent = o.rent * 12;
  const collected = annualRent * (1 - o.voidWeeks / 52);
  const interest = loan * (o.rate / 100);
  const costs = collected * (o.mgmtPct / 100) + collected * (o.maintPct / 100) + o.insurance + o.other;
  const net = collected - costs - interest;
  const gross = (annualRent / o.price) * 100;
  const netYield = ((collected - costs) / o.price) * 100;
  const roi = (net / cashIn) * 100;
  const inputs: [string, keyof typeof o, string?][] = [['Purchase price (£)', 'price'], ['Deposit (%)', 'depositPct'], ['Interest rate, interest-only (%)', 'rate', '0.1'], ['Monthly rent (£)', 'rent'], ['Empty weeks a year', 'voidWeeks'], ['Letting agent fee (% of rent)', 'mgmtPct', '0.5'], ['Repairs (% of rent)', 'maintPct', '0.5'], ['Insurance (£/yr)', 'insurance'], ['Other costs (£/yr)', 'other'], ['Legal and purchase fees (£)', 'fees']];
  const card = (l: string, v: string, sub?: string) => (<div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs uppercase text-slate-500">{l}</p><p className="text-2xl font-bold text-slate-900">{v}</p>{sub && <p className="text-xs text-slate-500">{sub}</p>}</div>);
  return (
    <div>
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        {inputs.map(([l, k, step]) => (<label key={k} className="text-xs font-medium text-slate-600">{l}<input type="number" step={step || 1} min={0} className={field} value={o[k]} onChange={set(k)} /></label>))}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {card('Gross yield', `${gross.toFixed(1)}%`, 'Annual rent ÷ price')}
        {card('Net yield', `${netYield.toFixed(1)}%`, 'After costs, before mortgage')}
        {card('Cash flow a month', formatMoney(Math.round(net / 12)), 'After interest and costs, before tax')}
        {card('Return on cash invested', `${roi.toFixed(1)}%`, `${formatMoney(Math.round(cashIn))} in (deposit, ${formatMoney(sdlt)} stamp duty, fees)`)}
      </div>
      <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <p>Is that rent realistic? A local letting agent can tell you what they would expect, and what they charge.</p>
        <Link href={`/valuation?intent=rent&price=${Math.round(o.price)}&rent=${Math.round(o.rent)}`} className="mt-2 inline-block font-semibold text-teal-800 underline">Ask local agents to check these figures</Link>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">Stamp duty includes the 5% higher rate for additional properties (England). Income tax, capital gains and any changes in rates or rent are not included. Illustration only, not tax or investment advice.</p>
    </div>
  );
}
