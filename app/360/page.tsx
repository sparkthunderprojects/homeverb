export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ProNav } from '@/components/pro/pro-nav';
import { JourneyRing } from '@/components/pro/journey-ring';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Homeverb 360 for estate agents and mortgage brokers | Homeverb',
  description: 'Homeverb 360 is the professional side of Homeverb: listings, enquiries, viewings, offers, valuations and reviews for estate agents, and leads for mortgage brokers.',
  alternates: { canonical: `${SITE_URL}/360` },
};

const RING = ['Listings', 'Enquiries', 'Viewings', 'Offers', 'Valuations', 'Reviews', 'Broker leads', 'Firm profiles'];

const PATHS = [
  { href: '/360/agents', title: 'Estate agents', text: 'Enquiries, viewing requests, offers and valuation requests in one workspace, with your listings kept up to date from your property software.', cta: 'See what agents get' },
  { href: '/360/brokers', title: 'Mortgage brokers', text: 'A profile checked against the FCA Register, and enquiries from buyers who chose your firm and agreed to share their details with it.', cta: 'See what brokers get' },
];

export default function Page() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <ProNav />
      <section className="bg-[#0d3a3c] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="text-sm font-medium text-teal-200">For property professionals</p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">Homeverb 360</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-200">The professional side of Homeverb. Everything that happens between a buyer finding a home and a review afterwards, handled in one place.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/360/agents" className="rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[#0d3a3c] transition hover:bg-teal-50">I am an estate agent</Link>
              <Link href="/360/brokers" className="rounded-lg border border-white/35 px-5 py-3 text-[15px] font-semibold text-white transition hover:bg-white/10">I am a mortgage broker</Link>
            </div>
          </div>
          <div className="hidden justify-center sm:flex"><JourneyRing items={RING} /></div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="choose">
        <h2 id="choose" className="text-3xl font-semibold tracking-tight">Choose your side</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {PATHS.map((p) => (
            <Link key={p.href} href={p.href} className="group flex flex-col rounded-2xl border border-slate-200 p-8 transition hover:border-[#124E50] hover:shadow-lg">
              <h3 className="text-2xl font-semibold tracking-tight">{p.title}</h3>
              <p className="mt-3 flex-1 leading-relaxed text-slate-600">{p.text}</p>
              <span className="mt-8 inline-flex items-center gap-2 font-semibold text-teal-700">{p.cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden /></span>
            </Link>
          ))}
        </div>
        <p className="mt-10 text-sm text-slate-600">Homeverb is free to join today. Already registered? Use <span className="font-semibold">Sign in</span> at the top of the page.</p>
      </section>
      <PublicFooter />
    </div>
  );
}
