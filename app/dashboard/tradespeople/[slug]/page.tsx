export const runtime = 'edge';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { TRADERVERB_URL, tradeLabel } from '@/lib/trade-list';
import { ShortlistPanel } from '@/components/dashboard/shortlist-button';

export const metadata = { title: 'Tradesperson', robots: { index: false } };

type Profile = {
  start_from: string | null; documents: { kind: string; label: string; expires_on: string | null; scheme?: string | null; reference?: string | null; seen_on?: string | null }[];
  id: string; jobs_completed: number; shortlisted: boolean; note: string; slug: string; business_name: string; description: string | null; trade_slugs: string[]; town: string; coverage: string[];
  phone: string; email: string; website: string | null; checked_id: boolean; checked_insurance: boolean; checked_address: boolean;
  featured: boolean; review_count: number; qualifications: string[];
  services: { title: string; description: string | null; price_pence: number | null }[];
  reviews: { author_name: string; rating: number; body: string; trader_reply: string | null; created_at: string }[];
};

const btnMain = 'block rounded-[3px] bg-[#124E50] px-3 py-2.5 text-center text-[13.5px] font-semibold text-white hover:opacity-90';
const btnAlt = 'block rounded-[3px] border border-[#124E50] px-3 py-2.5 text-center text-[13.5px] font-semibold text-[#124E50] hover:bg-[#124E50]/5';
const card = 'rounded-[3px] border border-slate-200 bg-white p-5';
const SCHEMES: Record<string, { name: string; register?: string }> = {
  pli: { name: 'Public liability insurance' },
  gas_safe: { name: 'Gas Safe', register: 'https://www.gassaferegister.co.uk' },
  niceic: { name: 'NICEIC', register: 'https://www.niceic.com' },
  napit: { name: 'NAPIT', register: 'https://www.napit.org.uk' },
  other: { name: 'Other scheme' },
};
const longDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const pounds = (p: number) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

export default async function TradespersonProfile({ params }: { params: { slug: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const { data } = await supabase.schema('traderverb').rpc('agent_trader_profile', { p_slug: params.slug });
  const t = data as Profile | null;
  if (!t) notFound();

  const trades = Array.from(new Set(t.trade_slugs.map(tradeLabel)));
  const firstTrade = t.trade_slugs[0] ? tradeLabel(t.trade_slugs[0]).toLowerCase() : 'tradesperson';
  const tel = t.phone.replace(/[^+\d]/g, '');

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link href="/dashboard/tradespeople" className="text-[13.5px] font-semibold text-[#124E50] hover:underline">&larr; Back to the list</Link>
        <h1 className="ag-display mt-3 text-4xl font-semibold text-slate-900">
          {t.business_name}
          {t.featured && <span className="ml-3 rounded-[3px] border border-[#124E50] px-1.5 py-px align-middle text-xs font-bold text-[#124E50]">Paid listing</span>}
        </h1>
        <p className="mt-1.5 mb-5 text-sm text-slate-600">{[t.town, trades.join(', '), "On Traderverb's Contractor profile", t.start_from ? `Can start from ${longDate(t.start_from)}` : ''].filter(Boolean).join(' · ')}</p>

        <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3.5">
            {t.description && (
              <section className={card}><h2 className="mb-2 text-[15px] font-semibold text-slate-900">About</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{t.description}</p>
                <p className="mt-2 text-xs text-slate-500">Written by the tradesperson.</p></section>
            )}
            <section className={card}><h2 className="mb-2 text-[15px] font-semibold text-slate-900">Trades and areas</h2>
              <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 text-sm">
                <dt className="text-slate-500">Trades</dt><dd className="text-slate-800">{trades.join(', ') || 'Not listed'}</dd>
                <dt className="text-slate-500">Covers</dt><dd className="text-slate-800">{t.coverage?.length ? t.coverage.join(', ') : 'Not listed'}</dd>
              </dl></section>
            <section className={card}><h2 className="mb-2.5 text-[15px] font-semibold text-slate-900">Checked by Traderverb</h2>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {t.checked_id && <span className="rounded-[3px] bg-emerald-50 px-2 py-0.5 text-emerald-800">ID checked</span>}
                {t.checked_insurance && <span className="rounded-[3px] bg-emerald-50 px-2 py-0.5 text-emerald-800">Insurance checked</span>}
                {t.checked_address && <span className="rounded-[3px] bg-emerald-50 px-2 py-0.5 text-emerald-800">Address checked</span>}
                {!t.checked_id && !t.checked_insurance && !t.checked_address && <span className="text-sm text-slate-600">No checks completed yet.</span>}
              </div>
              {t.jobs_completed > 0 && <p className="mt-3 text-[13px] text-slate-600">{t.jobs_completed} job{t.jobs_completed === 1 ? '' : 's'} completed through Homeverb, confirmed by the letting agent.</p>}
              {t.documents.length > 0 && (
                <div className="mt-3 text-[13px] text-slate-600">
                  <p className="font-semibold text-slate-700">Certificates and insurance</p>
                  <ul className="mt-1.5 space-y-2">{t.documents.map((d, i) => {
                    const sc = d.scheme ? SCHEMES[d.scheme] : undefined;
                    return (
                      <li key={i} className="rounded-[3px] border border-slate-200 px-3 py-2">
                        <span className="font-semibold text-slate-800">{sc ? sc.name : d.label}</span>
                        {sc && d.label && <span className="text-slate-600"> · {d.label}</span>}
                        <span className="mt-0.5 block text-slate-600">
                          {[d.reference ? `Number ${d.reference}` : '', d.seen_on ? `Certificate seen ${longDate(d.seen_on)}` : 'Approved by Traderverb', d.expires_on ? `Expires ${longDate(d.expires_on)}` : 'No expiry date given'].filter(Boolean).join(' · ')}
                        </span>
                        {sc?.register && d.reference && <a href={sc.register} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-block text-[#124E50] underline underline-offset-2">Check the number on the {sc.name} register</a>}
                      </li>
                    );
                  })}</ul>
                  <p className="mt-2 text-xs text-slate-500">Certificate seen means the Traderverb team looked at the document. It is not a check made by the scheme itself. Numbers and expiry dates are as entered by the tradesperson.</p>
                </div>
              )}
              <p className="mt-2 text-[13px] text-slate-500">Ask to see insurance and qualifications yourself before you instruct anyone.</p></section>
            {t.services.length > 0 && (
              <section className={card}><h2 className="mb-2 text-[15px] font-semibold text-slate-900">Fixed-price services</h2>
                {t.services.map((s, i) => (
                  <div key={i} className="flex justify-between gap-4 border-t border-slate-100 py-2.5 first:border-0 first:pt-0 text-sm">
                    <span><b className="font-semibold text-slate-900">{s.title}</b>{s.description && <span className="block text-[13px] text-slate-500">{s.description}</span>}</span>
                    {s.price_pence != null && <b className="shrink-0 text-slate-900">{pounds(s.price_pence)}</b>}
                  </div>
                ))}</section>
            )}
            <section className={card}><h2 className="mb-3 text-[15px] font-semibold text-slate-900">Reviews on Traderverb ({t.review_count})</h2>
              {t.reviews.length === 0 ? <p className="text-sm text-slate-600">No published reviews yet.</p> : t.reviews.map((r, i) => (
                <div key={i} className="border-t border-slate-100 py-3 first:border-0 first:pt-0">
                  <p className="text-sm"><b className="font-semibold text-slate-900">{r.author_name}</b> <span aria-label={`${r.rating} out of 5`} className="ml-1 text-[13px] tracking-wide text-amber-700">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span></p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{r.body}</p>
                  {r.trader_reply && <p className="mt-2 border-l-[3px] border-[#124E50] bg-slate-50 px-3 py-2 text-[13px] text-slate-600"><b>Reply from {t.business_name}:</b> {r.trader_reply}</p>}
                </div>
              ))}
              {t.review_count > t.reviews.length && <p className="mt-3 text-xs text-slate-500">Showing the latest {t.reviews.length} of {t.review_count}. </p>}
              <p className="mt-2 text-xs text-slate-500">Homeverb does not rank tradespeople or edit reviews.</p></section>
          </div>

          <aside className="space-y-3.5 lg:sticky lg:top-4">
            <section className={card}><h2 className="mb-3 text-[15px] font-semibold text-slate-900">Contact directly</h2>
              <div className="space-y-2">
                <a href={`tel:${tel}`} className={btnMain}>Call {t.phone}</a>
                <a href={`mailto:${t.email}`} className={btnAlt}>Email</a>
                {t.website && <a href={/^https?:\/\//i.test(t.website) ? t.website : `https://${t.website}`} target="_blank" rel="noopener noreferrer nofollow" className={btnAlt}>Website</a>}
                <a href={`${TRADERVERB_URL}/traders/${t.slug}`} target="_blank" rel="noopener noreferrer" className={btnAlt}>View on Traderverb</a>
              </div></section>
            <section className={card}><h2 className="mb-2 text-[15px] font-semibold text-slate-900">Need them for a job?</h2>
              <p className="mb-3 text-[13px] leading-relaxed text-slate-600">Post a {firstTrade} job and they and others covering the area can apply. You choose who to contact.</p>
              <div className="space-y-2">
                <Link href="/dashboard/trade-jobs" className={btnAlt}>Post a job for a tradesperson</Link>
                <Link href={`/dashboard/trade-jobs?${new URLSearchParams({ invite: t.id, name: t.business_name, ...(t.trade_slugs[0] ? { trade: t.trade_slugs[0] } : {}), ...(t.town ? { town: t.town } : {}) }).toString()}`} className={btnAlt}>Send a job to them only</Link>
              </div></section>
            <section className={card}><h2 className="mb-2 text-[15px] font-semibold text-slate-900">Our regulars</h2><ShortlistPanel key={`${t.shortlisted}`} traderId={t.id} on={t.shortlisted} note={t.note} /></section>
          </aside>
        </div>
        <p className="mt-5 max-w-3xl text-xs leading-relaxed text-slate-500">You contact tradespeople directly: Homeverb does not pass on or assign jobs, and does not check the work they do.</p>
      </main>
    </div>
  );
}
