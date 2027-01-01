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
  { name: 'Homeverb', url: 'https://homeverb.co.uk', host: 'homeverb.co.uk', tags: ['Property', 'UK'], logo: '/logo.png', bg: 'linear-gradient(135deg,#cfe3df,#e6efe3)', text: 'Property search, estate agents, sold prices and area guides across the UK. Free for buyers and renters.' },
  { name: 'Roomverb', url: 'https://roomverb.co.uk', host: 'roomverb.co.uk', tags: ['Rooms', 'Flatshares'], logo: '/brand/roomverb-logo.png', bg: 'linear-gradient(135deg,#dde6f3,#ebf1fb)', text: 'Rooms to rent and flatshares across the UK. Find your room, find your people.' },
];

export default function OurSites() {
  return (
    <div className="min-h-screen bg-[#f6f7f7]">
      <PublicNav />
      <header className="bg-[#0d3a3c] text-white">
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-16 sm:px-6 lg:px-12">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#7fb3ae]">Our sites</p>
          <h1 className="mt-3 max-w-3xl text-[44px] font-bold leading-[1.1]">Independent websites built in the UK</h1>
          <p className="mt-3.5 max-w-2xl text-[17px] text-slate-300">Each site does one job well, with its own data, its own sources and its own team behind it.</p>
          <dl className="mt-8 flex gap-[46px]">
            <div><dt className="sr-only">Live sites</dt><dd className="text-[26px] font-bold">{SITES.length}</dd><p className="text-[12.5px] text-slate-400">live sites</p></div>
            <div><dd className="text-[26px] font-bold">UK</dd><p className="text-[12.5px] text-slate-400">based and focused</p></div>
          </dl>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-11 sm:px-6 lg:px-12">
        <div className="grid gap-[22px] md:grid-cols-2 lg:grid-cols-3">
          {SITES.map((s) => (
            <article key={s.name} className="overflow-hidden border border-[#e3e7e7] bg-white shadow-[0_1px_2px_rgba(0,0,0,.04),0_8px_18px_rgba(0,0,0,.05)]" style={{ borderRadius: 8 }}>
              <div className="flex h-[170px] items-center justify-center" style={{ background: s.bg }}><img src={s.logo} alt={s.name} style={{ height: 64, width: 'auto' }} /></div>
              <div className="px-5 pb-5 pt-[18px]">
                <h2 className="mb-1 text-lg font-bold text-slate-900">{s.name}</h2>
                <p className="mb-3.5 text-sm leading-snug text-[#5b6b6c]">{s.text}</p>
                <p className="flex gap-1.5 text-[11.5px]">{s.tags.map((t) => <span key={t} className="bg-[#e4efee] px-2 py-0.5 text-[#124E50]" style={{ borderRadius: 3 }}>{t}</span>)}</p>
                <a href={s.url} target={s.name === 'Homeverb' ? undefined : '_blank'} rel={s.name === 'Homeverb' ? undefined : 'noopener'} className="mt-3.5 block text-sm font-semibold text-[#124E50] hover:underline">Visit {s.host} →</a>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border border-[#e3e7e7] bg-white px-[30px] py-[26px]" style={{ borderRadius: 8 }}>
          <div><p className="font-bold text-slate-900">Partnerships and press</p><p className="mt-1 text-sm text-[#5b6b6c]">Logos and short descriptions of each site.</p></div>
          <Link href="/press" className="bg-[#124E50] px-[18px] py-2.5 text-sm font-semibold text-white" style={{ borderRadius: 4 }}>Press and logos</Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
