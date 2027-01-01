/* eslint-disable @next/next/no-img-element */
export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Our sites | Homeverb',
  description: 'Homeverb and Roomverb: independent UK websites for finding a home and finding a room.',
  alternates: { canonical: `${SITE_URL}/our-sites` },
};

const SITES = [
  { name: 'Homeverb', url: 'https://homeverb.co.uk', host: 'homeverb.co.uk', tags: ['Property', 'UK'], logo: '/logo.png', bg: 'from-teal-50 to-emerald-50', text: 'Property search, estate agents, sold prices and area guides across the UK. Free for buyers and renters.' },
  { name: 'Roomverb', url: 'https://roomverb.co.uk', host: 'roomverb.co.uk', tags: ['Rooms', 'Flatshares'], logo: '/brand/roomverb-logo.png', bg: 'from-blue-50 to-sky-50', text: 'Rooms to rent and flatshares across the UK. Find your room, find your people.' },
];

export default function OurSites() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <header className="bg-[#0d3a3c] text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-200">Our sites</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-bold tracking-tight">Independent websites built in the UK</h1>
          <p className="mt-3 max-w-2xl text-lg text-slate-200">Each site does one job, with its own data and its own sources.</p>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {SITES.map((s) => (
            <article key={s.name} className="overflow-hidden border border-slate-200 bg-white shadow-sm" style={{ borderRadius: 6 }}>
              <div className={`flex h-40 items-center justify-center bg-gradient-to-br ${s.bg}`}><img src={s.logo} alt={s.name} style={{ height: 56, width: 'auto' }} /></div>
              <div className="p-5">
                <h2 className="text-lg font-bold text-slate-900">{s.name}</h2>
                <p className="mt-1 text-sm text-slate-600">{s.text}</p>
                <p className="mt-3 flex gap-2 text-xs">{s.tags.map((t) => <span key={t} className="bg-teal-50 px-2 py-0.5 text-teal-800" style={{ borderRadius: 3 }}>{t}</span>)}</p>
                <a href={s.url} target={s.name === 'Homeverb' ? undefined : '_blank'} rel={s.name === 'Homeverb' ? undefined : 'noopener'} className="mt-4 inline-block text-sm font-semibold text-[#124E50] hover:underline">Visit {s.host} →</a>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white p-6" style={{ borderRadius: 6 }}>
          <div><p className="font-semibold text-slate-900">Logos and descriptions</p><p className="text-sm text-slate-600">Download our logos and read the short descriptions of each site.</p></div>
          <Link href="/press" className="bg-[#124E50] px-4 py-2 text-sm font-semibold text-white" style={{ borderRadius: 4 }}>Press and logos</Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
