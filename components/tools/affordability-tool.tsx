'use client';
import { setBudget } from '@/components/property/budget';

import { useState } from 'react';
import Link from 'next/link';
import { formatMoney, monthlyPayment } from '@/lib/property-utils';

const field = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';

export function AffordabilityTool() {
  const [income, setIncome] = useState(45000);
  const [partner, setPartner] = useState(0);
  const [deposit, setDeposit] = useState(30000);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(25);
  const total = income + partner;
  const tiers = [
    { label: 'Cautious', mult: 4, note: 'Leaves the most room if rates or costs rise.' },
    { label: 'Typical', mult: 4.5, note: 'A common maximum from mainstream lenders.' },
    { label: 'Stretch', mult: 5, note: 'Only some lenders, usually for higher earners or strong profiles.' },
  ].map((t) => {
    const loan = total * t.mult;
    const price = loan + deposit;
    return { ...t, loan, price, monthly: Math.round(monthlyPayment(loan, rate, years)), search: Math.floor(price / 5000) * 5000 };
  });

  return (
    <div>
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
        {([
          ['Your gross income (£/yr)', income, setIncome],
          ['Partner income (£/yr)', partner, setPartner],
          ['Deposit (£)', deposit, setDeposit],
          ['Interest rate (%)', rate, setRate],
          ['Term (years)', years, setYears],
        ] as const).map(([l, v, set]) => (
          <label key={l} className="text-xs font-medium text-slate-600">{l}
            <input type="number" min={0} step={l.includes('rate') ? 0.1 : 1000} className={field} value={v} onChange={(e) => set(Number(e.target.value) || 0)} />
          </label>
        ))}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {tiers.map((t) => (
          <div key={t.label} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.label} · {t.mult}× income</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{formatMoney(t.price)}</p>
            <p className="text-sm text-slate-600">Borrow {formatMoney(Math.round(t.loan))}, about {formatMoney(t.monthly)} a month</p>
            <p className="mt-2 text-xs text-slate-500">{t.note}</p>
            <button type="button" onClick={() => setBudget(t.search)} className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-1.5 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50">Use as my budget on search results</button>
            <Link href={`/properties?listing_type=sale&max_price=${t.search}`} className="mt-4 block rounded-lg bg-[#124E50] px-3 py-2 text-center text-sm font-semibold text-white hover:opacity-90">Search homes to {formatMoney(t.search)}</Link>
          </div>
        ))}
      </div>
      <p className="mt-5 text-xs leading-relaxed text-slate-500">Lenders also look at your debts, outgoings, credit history and employment, so what you can actually borrow may be lower. Repayment mortgage assumed. This is a guide, not a mortgage offer or advice. <Link href="/mortgage-calculator" className="font-medium text-teal-700 hover:underline">Try the full mortgage calculator</Link>.</p>
      <p className="mt-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">Want to know what a lender would really offer? <Link href="/mortgage-brokers" className="font-semibold text-teal-700 hover:underline">Find an FCA-authorised mortgage broker</Link>. You choose who to contact.</p>
    </div>
  );
}
