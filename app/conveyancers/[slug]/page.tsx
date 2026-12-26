export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';
import { CONVEYANCER_NOTE, CONVEYANCER_SERVICES, REGULATORS, safeUrl, type Conveyancer } from '@/lib/conveyancers';

async function load(slug: string) {
  const { data } = await createPublicClient().from('conveyancers_public').select('*').eq('slug', slug).maybeSingle();
  return (data as Conveyancer | null) || null;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = await load(params.slug);
  if (!c) return { title: 'Firm not found' };
  const title = `${c.name}${c.town ? `, conveyancers in ${c.town}` : ''} | Homeverb`;
  const description = (c.description || `${c.name}${c.town ? ` in ${c.town}` : ''} is listed on Homeverb. See their contact details.`).slice(0, 160);
  return { title, description, alternates: { canonical: `${SITE_URL}/conveyancers/${c.slug}` } };
}

export default async function ConveyancerPage({ params }: { params: { slug: string } }) {
  const c = await load(params.slug);
  if (!c) notFound();
  const site = safeUrl(c.website);
  const reg = REGULATORS[c.regulator] || REGULATORS.other;
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'LegalService', name: c.name, url: `${SITE_URL}/conveyancers/${c.slug}`, telephone: c.phone || undefined, email: c.email_public || undefined,
    description: c.description || undefined, areaServed: c.areas.length ? c.areas : undefined,
    address: c.town || c.postcode ? { '@type': 'PostalAddress', streetAddress: c.address || undefined, addressLocality: c.town || undefined, postalCode: c.postcode || undefined, addressCountry: 'GB' } : undefined,
  };
  const box = 'border border-slate-200 bg-white p-5';
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <nav className="mb-4 text-sm text-slate-500"><Link href="/conveyancers" className="hover:underline">Conveyancers</Link> / {c.name}</nav>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{c.name}</h1>
        <p className="text-slate-600">{[c.address, c.town, c.postcode].filter(Boolean).join(', ')}</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            {c.description && <section className={box} style={{ borderRadius: 3 }}><h2 className="font-semibold text-slate-900">About</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-700">{c.description}</p></section>}
            {c.services.length > 0 && <section className={box} style={{ borderRadius: 3 }}><h2 className="font-semibold text-slate-900">Services</h2><p className="mt-2 text-sm text-slate-700">{c.services.map((s) => CONVEYANCER_SERVICES[s]).join(', ')}</p></section>}
            {c.areas.length > 0 && <section className={box} style={{ borderRadius: 3 }}><h2 className="font-semibold text-slate-900">Areas they cover</h2><p className="mt-2 text-sm text-slate-700">{c.areas.join(', ')}</p></section>}
          </div>
          <aside className={`${box} h-fit text-sm`} style={{ borderRadius: 3 }}>
            <h2 className="font-semibold text-slate-900">Contact</h2>
            <ul className="mt-2 space-y-1.5 text-slate-700">
              {c.phone && <li>Phone: <a className="text-teal-700 hover:underline" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}>{c.phone}</a></li>}
              {c.email_public && <li>Email: <a className="break-all text-teal-700 hover:underline" href={`mailto:${c.email_public}`}>{c.email_public}</a></li>}
              {site && <li><a className="text-teal-700 hover:underline" href={site} target="_blank" rel="noopener noreferrer nofollow">Website</a></li>}
              {!c.phone && !c.email_public && !site && <li className="text-slate-500">No contact details have been given.</li>}
            </ul>
            <h2 className="mt-4 font-semibold text-slate-900">Regulation</h2>
            <p className="mt-1 text-slate-700">{reg.label}{c.regulator_number ? `, number ${c.regulator_number}` : ''}</p>
            <p className="mt-1 text-xs text-slate-500">{c.verified ? 'Homeverb checked this number against the regulator\'s register when the firm was listed. Check the register again before you instruct.' : 'This number was given by the firm and has not been checked by Homeverb.'}</p>
            {reg.href && <p className="mt-1"><a className="text-teal-700 hover:underline" href={reg.href} target="_blank" rel="noopener noreferrer">Check the register</a></p>}
            <p className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-600">Work at this firm? <Link href={`/conveyancers/claim/${c.slug}`} className="font-semibold text-teal-700 hover:underline">Claim this page</Link> to correct its details.</p>
          </aside>
        </div>
        <p className="mt-6 text-xs text-slate-500">{CONVEYANCER_NOTE}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
