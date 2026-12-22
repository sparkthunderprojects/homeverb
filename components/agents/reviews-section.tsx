import { Stars } from '@/components/agents/stars';

export type PublicReview = { id: string; rating: number; body: string; reviewer: string; kind: string; reply: string | null; created_at: string };
const KIND: Record<string, string> = { sale: 'Seller', let: 'Landlord', buy: 'Buyer', rent: 'Tenant' };

export function ReviewsSection({ reviews, summary, title }: { reviews: PublicReview[]; summary: { n: number; avg_rating: number } | null; title: string }) {
  if (!summary || summary.n === 0) return null;
  return (
    <section aria-labelledby="reviews-h">
      <h2 id="reviews-h" className="text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
      <div className="mt-3 flex items-center gap-3">
        <span className="text-4xl font-bold text-slate-900">{Number(summary.avg_rating).toFixed(1)}</span>
        <div><Stars value={Number(summary.avg_rating)} size={20} /><p className="text-sm text-slate-500">{summary.n} review{summary.n === 1 ? '' : 's'}, each from a one-time invitation sent by the agency</p></div>
      </div>
      <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
        {reviews.map((r) => (
          <li key={r.id} className="py-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Stars value={r.rating} /><span className="font-semibold text-slate-900">{r.reviewer}</span><span className="text-sm text-slate-500">{KIND[r.kind] || 'Customer'}, {new Date(r.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span></div>
            <p className="mt-2 max-w-[68ch] whitespace-pre-line text-slate-700">{r.body}</p>
            {r.reply && <div className="mt-3 max-w-[68ch] border-l-2 border-slate-300 pl-4 text-sm text-slate-600"><p className="font-semibold text-slate-800">Reply from the agency</p><p className="mt-0.5 whitespace-pre-line">{r.reply}</p></div>}
          </li>
        ))}
      </ul>
    </section>
  );
}
