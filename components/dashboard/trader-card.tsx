import Link from 'next/link';
import { TRADERVERB_URL, tradeLabel } from '@/lib/trade-list';
import { ShortlistButton } from '@/components/dashboard/shortlist-button';

export type TraderRow = {
  slug: string; business_name: string; trade_slugs: string[]; town: string; coverage?: string[]; phone: string; email: string; website: string | null;
  checked_id: boolean; checked_insurance: boolean; checked_address: boolean; review_count: number; featured?: boolean;
  id?: string; trader_id?: string; jobs_completed?: number; shortlisted?: boolean; note?: string; start_from?: string | null;
};

const btnMain = 'inline-flex items-center rounded-[3px] bg-[#124E50] px-3 py-2 text-[13px] font-semibold text-white hover:opacity-90';
const btnAlt = 'inline-flex items-center rounded-[3px] border border-[#124E50] px-3 py-2 text-[13px] font-semibold text-[#124E50] hover:bg-[#124E50]/5';

/** One tradesperson: what they do, the checks Traderverb has made, and how to contact them directly. */
export function TraderCard({ t, extra, children }: { t: TraderRow; extra?: React.ReactNode; children?: React.ReactNode }) {
  const trades = Array.from(new Set(t.trade_slugs.map(tradeLabel)));
  const areas = t.coverage?.length ? `Covers ${t.coverage.slice(0, 12).join(', ')}${t.coverage.length > 12 ? ` and ${t.coverage.length - 12} more` : ''}` : null;
  return (
    <article className="flex flex-col rounded-[3px] border border-slate-200 bg-white p-5">
      <h3 className="text-[17px] font-semibold text-slate-900">
        <Link href={`/dashboard/tradespeople/${t.slug}`} className="hover:underline">{t.business_name}</Link>
        {t.featured && <span className="ml-2 rounded-[3px] border border-[#124E50] px-1.5 py-px align-middle text-[11px] font-bold text-[#124E50]">Paid listing</span>}
      </h3>
      <p className="mt-0.5 text-[13px] text-slate-600">{[t.town, trades.join(', ')].filter(Boolean).join(' · ')}</p>
      <div className="my-3 flex flex-wrap gap-1.5 text-xs">
        {t.checked_id && <span className="rounded-[3px] bg-emerald-50 px-2 py-0.5 text-emerald-800">ID checked</span>}
        {t.checked_insurance && <span className="rounded-[3px] bg-emerald-50 px-2 py-0.5 text-emerald-800">Insurance checked</span>}
        {t.checked_address && <span className="rounded-[3px] bg-emerald-50 px-2 py-0.5 text-emerald-800">Address checked</span>}
        {t.start_from && <span className="rounded-[3px] bg-sky-50 px-2 py-0.5 text-sky-900">Can start from {new Date(t.start_from + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>}
        {areas && <span className="rounded-[3px] bg-slate-100 px-2 py-0.5 text-slate-700">{areas}</span>}
      </div>
      {(t.jobs_completed ?? 0) > 0 && <p className="text-[13px] text-slate-600">{t.jobs_completed} job{t.jobs_completed === 1 ? '' : 's'} completed through Homeverb, confirmed by the letting agent</p>}
      <p className="text-[13px] text-slate-600">{t.review_count > 0 ? `${t.review_count} review${t.review_count === 1 ? '' : 's'} on Traderverb` : 'No reviews yet'}</p>
      {t.shortlisted && t.note && <p className="mt-2 rounded-[3px] bg-amber-50 px-3 py-2 text-[13px] text-amber-900">Your note: {t.note}</p>}
      {extra}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <a href={`tel:${t.phone.replace(/[^+\d]/g, '')}`} className={btnMain}>Call {t.phone}</a>
        <a href={`mailto:${t.email}`} className={btnAlt}>Email</a>
        <Link href={`/dashboard/tradespeople/${t.slug}`} className={btnAlt}>View profile</Link>
        <a href={`${TRADERVERB_URL}/traders/${t.slug}`} target="_blank" rel="noopener noreferrer" className={btnAlt}>View on Traderverb</a>
        {t.shortlisted !== undefined && (t.id || t.trader_id) && <ShortlistButton traderId={(t.id || t.trader_id)!} on={t.shortlisted} />}
        {children}
      </div>
    </article>
  );
}
