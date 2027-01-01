/* eslint-disable @next/next/no-img-element */
export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Press and logos | Homeverb',
  description: 'Logos and short descriptions of Homeverb and Roomverb for people writing about our sites.',
  alternates: { canonical: `${SITE_URL}/press` },
};

const LOGOS = [
  { name: 'Homeverb', text: 'Property search, estate agents, sold prices and area guides across the UK.', files: [['Logo (dark text)', '/logo.png', '#ffffff'], ['Logo (white text)', '/logo-light.png', '#0d3a3c']] },
  { name: 'Roomverb', text: 'Rooms to rent and flatshares across the UK.', files: [['Logo', '/brand/roomverb-logo.png', '#ffffff']] },
];

export default function Press() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Press and logos</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Logos and short descriptions for anyone writing about our sites. See all of them on <Link href="/our-sites" className="font-medium text-teal-700 hover:underline">Our sites</Link>.</p>
        <div className="mt-6 space-y-5">
          {LOGOS.map((s) => (
            <section key={s.name} className="border border-slate-200 bg-white p-5" style={{ borderRadius: 6 }}>
              <h2 className="text-lg font-bold text-slate-900">{s.name}</h2>
              <p className="mt-1 text-sm text-slate-600">{s.text}</p>
              <div className="mt-4 flex flex-wrap gap-4">
                {s.files.map(([label, src, bg]) => (
                  <div key={src} className="w-64">
                    <div className="flex h-24 items-center justify-center border border-slate-200" style={{ background: bg, borderRadius: 6 }}><img src={src} alt={`${s.name} logo`} style={{ height: 44, width: 'auto' }} /></div>
                    <p className="mt-1.5 flex justify-between text-sm"><span className="text-slate-600">{label}</span><a href={src} download className="font-semibold text-teal-700 hover:underline">Download PNG</a></p>
                  </div>
                ))}
              </div>
            </section>
          ))}
          <section className="border border-slate-200 bg-white p-5 text-sm text-slate-600" style={{ borderRadius: 6 }}>
            <h2 className="mb-1 text-lg font-bold text-slate-900">Using our logos</h2>
            <p>Use each logo as supplied, on a plain background, with clear space around it. Do not change its colours, stretch it or add effects. Figures from our pages can be quoted with a link to the page they came from.</p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
