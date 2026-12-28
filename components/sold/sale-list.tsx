import Link from 'next/link';
import { PROPERTY_TYPES, gbp, niceDate, pctChange, soldAddress, titleCase } from '@/lib/sold-utils';
import { type Sale } from '@/lib/sold-store';
import { addressHref } from '@/lib/sold-address';

export function SaleList({ sales }: { sales: Sale[] }) {
  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
      {sales.map((r, i) => {
        const change = pctChange(r.price, r.prevPrice);
        return (
          <li key={`${r.pc}-${r.date}-${r.paon}-${r.saon}-${i}`} className="flex items-start justify-between gap-4 p-4 transition hover:bg-slate-50">
            <div className="min-w-0">
              <Link href={addressHref(r)} className="block font-semibold text-slate-900 hover:text-teal-700">{soldAddress(r)}</Link>
              <p className="text-sm text-slate-500">{r.pc}</p>
              <p className="mt-1 text-xs text-slate-500">
                {[PROPERTY_TYPES[r.type], r.tenure === 'F' ? 'Freehold' : r.tenure === 'L' ? 'Leasehold' : null, r.isNew ? 'New build' : null].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-lg font-bold text-slate-900">{gbp(r.price)}</p>
              <p className="text-xs text-slate-500">{niceDate(r.date)}</p>
              {change != null && <p className={`text-xs font-semibold ${change >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{change >= 0 ? '+' : ''}{change.toFixed(0)}% since last sale</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export const SOLD_ATTRIBUTION = 'Contains HM Land Registry data © Crown copyright and database right. This data is licensed under the Open Government Licence v3.0. Sales are recorded from 1995; the most recent weeks may not appear yet.';
