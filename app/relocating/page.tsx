export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';

export const metadata: Metadata = {
  title: 'Relocating for work: find a home and see local jobs',
  description: 'Moving to a new area for work? Search homes to buy or rent where you are going, with the local jobs market beside them.',
  alternates: { canonical: '/relocating' },
};

export default function RelocatingPage({ searchParams }: { searchParams: { listing_type?: string } }) {
  const buy = searchParams.listing_type === 'sale';
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <section aria-label="Search homes and jobs where you are moving" className="relative bg-[#e4edf9] bg-cover bg-left bg-no-repeat" style={{ backgroundImage: "url('/relocating-hero.webp')" }}>
        <div className="mx-auto flex min-h-[520px] max-w-[1440px] items-center px-4 py-14 sm:min-h-[600px] sm:px-6 lg:px-10">
          <div className="w-full text-center lg:ml-auto lg:w-[58%]">
            <div className="inline-flex rounded-xl bg-white p-1 text-sm font-semibold shadow-sm">
              <Link href="/relocating" className={`rounded-lg px-4 py-2 ${!buy ? 'bg-[#124E50] text-white' : 'text-slate-700'}`}>To rent</Link>
              <Link href="/relocating?listing_type=sale" className={`rounded-lg px-4 py-2 ${buy ? 'bg-[#124E50] text-white' : 'text-slate-700'}`}>To buy</Link>
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl md:text-6xl">Relocating for work?</h1>
            <p className="mx-auto mt-4 max-w-xl text-lg text-slate-800 sm:text-xl">Search homes where you are going, with the local jobs on the same page.</p>
            <form action="/properties" method="get" className="mt-7 grid gap-2 rounded-xl bg-white p-3 text-left shadow-md sm:grid-cols-[minmax(0,1fr)_auto]">
              <input type="hidden" name="relocating" value="1" />
              <input type="hidden" name="listing_type" value={buy ? 'sale' : 'rent'} />
              <input name="location" required maxLength={80} placeholder="Town, city or postcode" aria-label="Where are you moving to" className="h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-900" />
              <button className="h-12 rounded-lg bg-[#124E50] px-8 text-sm font-semibold text-white hover:opacity-90">Search homes and jobs</button>
            </form>
          </div>
        </div>
      </section>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-600">Jobs only appear when you search this way, so normal searches stay clear.</p>
        <p className="mt-2 text-xs text-slate-500">Job listings come from Reed, and applications are made on reed.co.uk. Homeverb does not recommend any employer.</p>
      </main>
    </div>
  );
}
