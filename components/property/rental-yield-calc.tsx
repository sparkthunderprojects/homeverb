'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { RentEstimate } from '@/lib/rent-yield';

const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;
const pc = (n: number) => `${n.toFixed(1)}%`;
const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function RentalYieldCalc({ price, est }: { price: number; est: RentEstimate }) {
  const yieldFor = (monthly: number) => ((monthly * 12) / price) * 100;
  const lo = est.bases[0];
  const hi = est.bases[est.bases.length - 1];
  const mid = Math.round((lo.monthly + hi.monthly) / 2);
  const [own, setOwn] = useState(String(mid));
  const ownRent = Number(own.replace(/[^0-9.]/g, '')) || 0;
  const same = lo.monthly === hi.monthly;
  const headline = same ? pc(yieldFor(lo.monthly)) : `${pc(yieldFor(lo.monthly))} to ${pc(yieldFor(hi.monthly))}`;
  const rentFor = (y: number) => (price * (y / 100)) / 12;

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5" aria-label="Rental yield">
      <h2 className="text-lg font-bold text-slate-900">Rental yield</h2>
      <p className="mt-1 text-sm text-slate-600">
        What this home could return as a rental, based on average rents in {est.area}. An estimate, not a quote.
      </p>

      <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-1">
        <div>
          <p className="text-sm text-slate-600">Estimated gross yield at the asking price</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{headline}</p>
          <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
            {est.bases.map((b) => (
              <li key={b.label} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="text-slate-700">Average rent, {b.label} in {est.area}</span>
                <span className="whitespace-nowrap font-semibold text-slate-900">{gbp(b.monthly)} a month <span className="font-normal text-slate-500">· {pc(yieldFor(b.monthly))}</span></span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg bg-slate-50 p-4">
          <label htmlFor="own-rent" className="text-sm font-semibold text-slate-800">Try your own rent</label>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-slate-500">£</span>
            <input
              id="own-rent"
              inputMode="numeric"
              value={own}
              onChange={(e) => setOwn(e.target.value)}
              className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
            <span className="text-sm text-slate-600">a month</span>
          </div>
          <p className="mt-3 text-sm text-slate-700">
            {ownRent > 0 ? (
              <>That is <span className="font-semibold text-slate-900">{gbp(ownRent * 12)}</span> a year, a gross yield of <span className="font-semibold text-slate-900">{pc(yieldFor(ownRent))}</span>.</>
            ) : (
              <>Enter a monthly rent to see the yield.</>
            )}
          </p>
          <p className="mt-2 text-sm text-slate-600">
            To reach a 5% gross yield you would need about <span className="font-semibold text-slate-800">{gbp(rentFor(5))}</span> a month, and for 6% about <span className="font-semibold text-slate-800">{gbp(rentFor(6))}</span>.
          </p>
          <Link href={`/buy-to-let?price=${Math.round(price)}&rent=${ownRent > 0 ? Math.round(ownRent) : mid}`} className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline">
            Work out costs and monthly cash flow
          </Link>
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Gross yield is a year of rent divided by the asking price. It leaves out running costs, mortgage interest, tax, empty weeks and fees, so it is higher than what you would keep.
        The rents are averages across every private tenancy in {est.area} ({monthName(est.month)}), so they can differ from what a new tenant would pay for this home, and they take no account of its condition or exact location.
        Illustration only, not investment advice.
      </p>
      <p className="mt-1 text-xs text-slate-400">
        Source: Office for National Statistics, Price Index of Private Rents. Contains public sector information licensed under the Open Government Licence v3.0.
      </p>
    </section>
  );
}
