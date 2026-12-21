export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { PrintButton } from '@/components/tools/print-button';
import { PriceInsights } from '@/components/property/price-insights';
import { AreaChecks } from '@/components/property/area-checks';
import { AreaPriceBox } from '@/components/hpi/area-price-box';
import { loadInsights, buyCosts } from '@/lib/insights';
import { formatMoney, formatPrice } from '@/lib/property-utils';
import { gbp, niceDate, soldAddress } from '@/lib/sold-utils';

export const metadata: Metadata = { title: 'Buyer report | Homeverb', robots: { index: false, follow: false } };

export default async function ReportPage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: p } = await supabase.from('properties').select('*, property_images(url, position), agents:agency_id (name, phone)').eq('id', params.id).maybeSingle();
  if (!p) notFound();
  const ins = await loadInsights(p);
  const img = (p.property_images || []).slice().sort((a: any, b: any) => a.position - b.position)[0]?.url;
  const agent = Array.isArray(p.agents) ? p.agents[0] : p.agents;
  const isSale = p.listing_type === 'sale';
  const c = isSale && p.price ? buyCosts(p.price, { depositPct: 10, firstTime: false, additional: false, rate: 5, years: 25, legal: 1800, survey: 600, moving: 700 }) : null;
  const address = [p.address_line_1, p.address_line_2, p.town, p.county, p.postcode].filter(Boolean).join(', ');
  const facts = [p.bedrooms != null && `${p.bedrooms} bed`, p.bathrooms != null && `${p.bathrooms} bath`, p.property_type, p.tenure, p.epc_rating && `EPC ${p.epc_rating}`, p.council_tax_band && `Council tax band ${p.council_tax_band}`].filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-50 print:bg-white">
      <div className="print:hidden"><PublicNav /></div>
      <main className="mx-auto max-w-3xl px-4 py-8 print:max-w-none print:py-0">
        <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
          <Link href={`/properties/${p.id}`} className="text-sm font-medium text-teal-700 hover:underline">Back to the listing</Link>
          <PrintButton />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Homeverb buyer report · {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{address}</h1>
        <div className="mt-4 flex gap-4">
          {img && /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="" className="h-36 w-52 shrink-0 rounded-lg object-cover" />}
          <div>
            <p className="text-3xl font-bold text-slate-900">{formatPrice(p)}</p>
            <p className="mt-1 text-sm capitalize text-slate-600">{facts.join(' · ')}</p>
            {agent?.name && <p className="mt-2 text-sm text-slate-600">Marketed by {agent.name}{agent.phone ? `, ${agent.phone}` : ''}</p>}
          </div>
        </div>

        <PriceInsights p={p} ins={ins} />

        {c && (
          <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">Cost to buy (illustration)</h2>
            <p className="mt-1 text-sm text-slate-600">Assumes a 10% deposit, 5% interest over 25 years, England stamp duty rates, and allowances of £1,800 legal, £600 survey and £700 moving.</p>
            <dl className="mt-3 space-y-1.5 text-sm">
              {[['Deposit', c.deposit], ['Stamp duty', c.sdlt], ['Fees and moving', 3100]].map(([l, v]) => (
                <div key={l as string} className="flex justify-between border-b border-slate-100 pb-1"><dt className="text-slate-600">{l}</dt><dd className="font-medium">{formatMoney(v as number)}</dd></div>
              ))}
              <div className="flex justify-between pt-1"><dt className="font-semibold">Cash needed up front</dt><dd className="font-bold">{formatMoney(c.upfront)}</dd></div>
              <div className="flex justify-between"><dt className="font-semibold">Monthly repayment</dt><dd className="font-bold">{formatMoney(c.monthly)}</dd></div>
            </dl>
          </section>
        )}

        <AreaPriceBox town={p.town} />

        {ins && ins.recent.length > 0 && (
          <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">Recent sales in {p.postcode}</h2>
            <ul className="mt-2 divide-y divide-slate-100 text-sm">
              {ins.recent.map((s, i) => (<li key={i} className="flex justify-between gap-3 py-1.5"><span className="truncate text-slate-700">{soldAddress(s)}</span><span className="shrink-0"><span className="font-semibold">{gbp(s.price)}</span> <span className="text-slate-500">{niceDate(s.date)}</span></span></li>))}
            </ul>
          </section>
        )}

        <AreaChecks lat={p.latitude} lng={p.longitude} postcode={p.postcode} />

        <p className="mt-8 text-xs leading-relaxed text-slate-500">
          Contains HM Land Registry data © Crown copyright and database right, licensed under the Open Government Licence v3.0. Crime data from data.police.uk and flood data from the Environment Agency, also under the OGL. Listing details come from the agent and may change. This report is a guide only and is not a valuation, survey or financial advice.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
