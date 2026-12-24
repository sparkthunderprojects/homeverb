export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { BrokerLeadForm } from '@/components/broker/lead-form';
import { SITE_URL } from '@/lib/site';
import { RISK_WARNING, fcaRegisterUrl } from '@/lib/broker-constants';

async function load(slug: string) {
  const supabase = createPublicClient();
  const { data: b } = await supabase.from('brokers').select('*').eq('slug', slug).eq('status', 'approved').in('listing_status', ['active', 'comped', 'past_due']).maybeSingle();
  if (!b) return { b: null as any, advisers: [] as any[] };
  const { data: advisers } = await supabase.from('broker_advisers').select('*').eq('broker_id', b.id).eq('is_public', true).order('full_name');
  return { b: b as any, advisers: (advisers as any[]) || [] };
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { b } = await load(params.slug);
  if (!b) return { title: 'Broker not found' };
  const title = `${b.name}${b.city ? `, mortgage broker in ${b.city}` : ''} | Homeverb`;
  const description = (b.description || `${b.name} is an FCA-authorised mortgage broker${b.city ? ` in ${b.city}` : ''}. See their advisers and ask for a call.`).slice(0, 160);
  return { title, description, alternates: { canonical: `${SITE_URL}/brokers/${b.slug}` }, openGraph: { title, description, images: b.logo_url ? [b.logo_url] : [] } };
}

export default async function BrokerPage({ params }: { params: { slug: string } }) {
  const { b, advisers } = await load(params.slug);
  if (!b) notFound();
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'FinancialService', name: b.name, url: `${SITE_URL}/brokers/${b.slug}`, image: b.logo_url || undefined,
    telephone: b.phone || undefined, email: b.email || undefined, description: b.description || undefined,
    areaServed: (b.areas || []).length ? b.areas : undefined, address: b.city ? { '@type': 'PostalAddress', addressLocality: b.city, postalCode: b.postcode || undefined, addressCountry: 'GB' } : undefined,
  };
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <nav className="mb-4 text-sm text-slate-500"><Link href="/mortgage-brokers" className="hover:underline">Mortgage brokers</Link> / {b.name}</nav>
        <div className="flex items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {b.logo_url && <img src={b.logo_url} alt={`${b.name} logo`} className="h-16 w-16 rounded-lg bg-white object-contain" />}
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{b.name}</h1>
            <p className="text-slate-600">{[b.city, b.whole_of_market ? 'Whole of market' : null].filter(Boolean).join(' · ')}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {b.description && <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-900">About</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-700">{b.description}</p></section>}
            {b.fee_info && <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-900">How they charge</h2><p className="mt-2 text-sm text-slate-700">{b.fee_info}</p></section>}
            {advisers.length > 0 && (
              <section>
                <h2 className="mb-3 font-semibold text-slate-900">Advisers</h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {advisers.map((a) => (
                    <li key={a.id}>
                      <Link href={`/mortgage-advisers/${a.slug}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-500">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {a.photo_url ? <img src={a.photo_url} alt={a.full_name} className="h-14 w-14 rounded-full object-cover" /> : <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-200 font-bold text-slate-600">{a.full_name.slice(0, 1)}</span>}
                        <span><span className="block font-semibold text-slate-900">{a.full_name}</span><span className="block text-sm text-slate-500">{a.job_title || 'Mortgage adviser'}</span></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <BrokerLeadForm brokerId={b.id} brokerName={b.name} />
          </div>
          <aside className="space-y-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold text-slate-900">Regulation</h2>
              <p className="mt-2 text-slate-700">{b.firm_type === 'appointed_representative' ? `Appointed representative${b.principal_firm ? ` of ${b.principal_firm}` : ''}.` : 'Authorised and regulated by the Financial Conduct Authority.'} FRN {b.frn}.</p>
              <a href={fcaRegisterUrl(b.frn)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-semibold text-teal-700 hover:underline">Check the FCA Register</a>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-slate-700">
              {b.phone && <p>Phone: <a className="text-teal-700 hover:underline" href={`tel:${b.phone}`}>{b.phone}</a></p>}
              {b.email && <p>Email: <a className="text-teal-700 hover:underline" href={`mailto:${b.email}`}>{b.email}</a></p>}
              {b.website && <p><a className="text-teal-700 hover:underline" href={b.website} target="_blank" rel="noopener noreferrer nofollow">Website</a></p>}
              {(b.areas || []).length > 0 && <p className="mt-2">Covers: {b.areas.join(', ')}</p>}
              {(b.languages || []).length > 0 && <p>Languages: {b.languages.join(', ')}</p>}
            </div>
            <p className="text-xs text-slate-500">{RISK_WARNING}</p>
          </aside>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
