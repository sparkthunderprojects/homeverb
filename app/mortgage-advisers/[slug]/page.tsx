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
  const { data } = await supabase.from('broker_advisers').select('*, brokers:broker_id (id, name, slug, frn, status, listing_status, firm_type, principal_firm)').eq('slug', slug).eq('is_public', true).maybeSingle();
  return data as any;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await load(params.slug);
  if (!p || (p.brokers?.status !== 'approved' || !['active', 'comped', 'past_due'].includes(p.brokers?.listing_status))) return { title: 'Adviser not found' };
  const title = `${p.full_name}${p.job_title ? `, ${p.job_title}` : ', mortgage adviser'} at ${p.brokers.name} | Homeverb`;
  const description = (p.bio || `${p.full_name} is a mortgage adviser at ${p.brokers.name}. Ask for a call.`).slice(0, 160);
  return { title, description, alternates: { canonical: `${SITE_URL}/mortgage-advisers/${p.slug}` }, openGraph: { title, description, images: p.photo_url ? [p.photo_url] : [] } };
}

export default async function AdviserPage({ params }: { params: { slug: string } }) {
  const p = await load(params.slug);
  if (!p || (p.brokers?.status !== 'approved' || !['active', 'comped', 'past_due'].includes(p.brokers?.listing_status))) notFound();
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Person', name: p.full_name, jobTitle: p.job_title || undefined, image: p.photo_url || undefined,
    url: `${SITE_URL}/mortgage-advisers/${p.slug}`, knowsAbout: (p.areas || []).length ? p.areas : undefined, knowsLanguage: (p.languages || []).length ? p.languages : undefined,
    worksFor: { '@type': 'FinancialService', name: p.brokers.name, url: `${SITE_URL}/brokers/${p.brokers.slug}` },
  };
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.photo_url ? <img src={p.photo_url} alt={p.full_name} className="h-24 w-24 rounded-full object-cover" /> : <span className="flex h-24 w-24 items-center justify-center rounded-full bg-slate-200 text-2xl font-bold text-slate-600">{p.full_name.slice(0, 1)}</span>}
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{p.full_name}</h1>
            <p className="text-slate-600">{p.job_title || 'Mortgage adviser'} at <Link href={`/brokers/${p.brokers.slug}`} className="text-teal-700 hover:underline">{p.brokers.name}</Link></p>
            <p className="text-xs text-slate-500">FRN {p.brokers.frn} · <a className="underline" href={fcaRegisterUrl(p.brokers.frn)} target="_blank" rel="noopener noreferrer">FCA Register</a></p>
          </div>
        </div>
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
          {p.bio && <p className="whitespace-pre-line">{p.bio}</p>}
          <dl className="mt-3 grid gap-1">
            {p.qualifications && <div><dt className="inline font-medium">Qualifications: </dt><dd className="inline">{p.qualifications}</dd></div>}
            {p.years_experience != null && <div><dt className="inline font-medium">Experience: </dt><dd className="inline">{p.years_experience} years</dd></div>}
            {(p.areas || []).length > 0 && <div><dt className="inline font-medium">Covers: </dt><dd className="inline">{p.areas.join(', ')}</dd></div>}
            {(p.languages || []).length > 0 && <div><dt className="inline font-medium">Languages: </dt><dd className="inline">{p.languages.join(', ')}</dd></div>}
          </dl>
        </section>
        <div className="mt-6"><BrokerLeadForm brokerId={p.brokers.id} brokerName={p.full_name} adviserId={p.id} source="adviser" /></div>
        <p className="mt-4 text-xs text-slate-500">{RISK_WARNING}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
