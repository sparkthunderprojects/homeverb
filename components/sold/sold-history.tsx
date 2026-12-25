import Link from 'next/link';
import { PROPERTY_TYPES, gbp, niceDate, pctChange, soldAddress } from '@/lib/sold-utils';
import { getSectorRaw, pcSlug, toSales } from '@/lib/sold-store';
import { matchSales } from '@/lib/sold-match';

/** Previous sales of this very address, from HM Land Registry Price Paid Data. Shown only when the address clearly matches one property. */
export async function SoldHistory({ address, postcode }: { address: { address_line_1: string | null; address_line_2?: string | null }; postcode: string | null | undefined }) {
  const pc = (postcode || '').trim().toUpperCase().replace(/\s+/g, '').replace(/^(.+)(.{3})$/, '$1 $2');
  if (!/^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/.test(pc)) return null;
  const [out, inn] = pc.split(' ');
  const raw = await getSectorRaw(out, inn[0]);
  if (!raw) return null;
  const hit = matchSales(toSales(raw).filter((s) => s.pc === pc), address);
  if (!hit || hit.length === 0) return null;
  const a = hit[0];
  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5" aria-label="Previous sales at this address">
      <h2 className="text-lg font-bold text-slate-900">Previous sales at this address</h2>
      <p className="mt-1 text-sm text-slate-600">{soldAddress(a)}{PROPERTY_TYPES[a.type] ? `, ${PROPERTY_TYPES[a.type].toLowerCase()}` : ''}</p>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {hit.map((s, i) => {
            const ch = pctChange(s.price, s.prevPrice);
            return (
              <tr key={i} className="border-t border-slate-100 first:border-0">
                <td className="py-1.5 text-slate-600">{niceDate(s.date)}{s.isNew ? ' · New build' : ''}</td>
                <td className="py-1.5 text-right font-bold text-slate-900">{gbp(s.price)}</td>
                <td className={`w-24 py-1.5 text-right text-xs font-semibold ${ch == null ? '' : ch >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{ch == null ? '' : `${ch >= 0 ? '+' : ''}${ch.toFixed(0)}%`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Matched to this listing by address and postcode, so check it is the same property. Land Registry records the price paid on completion; it does not record extensions, renovations or the condition of the home. Recent sales can take a few weeks to appear. Contains HM Land Registry data © Crown copyright and database right, Open Government Licence v3.0.{' '}
        <Link href={`/sold-prices/postcode/${pcSlug(pc)}`} className="font-medium text-teal-700 hover:underline">Every sale in {pc}</Link>
      </p>
    </section>
  );
}
