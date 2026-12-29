export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AiBox } from '@/components/search/ai-box';
import { Sparkles } from 'lucide-react';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';

export const metadata: Metadata = {
  title: 'Relocating for work: find a home and see local jobs',
  description: 'Moving to a new area for work? Search homes to buy or rent where you are going, with the local jobs market beside them.',
  alternates: { canonical: '/relocating' },
};

export default function RelocatingPage({ searchParams }: { searchParams: { listing_type?: string; ai?: string } }) {
  const ai = searchParams.ai === '1';
  const buy = searchParams.listing_type === 'sale';
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <section aria-label="Search homes and jobs where you are moving" className="relative bg-[#e4edf9] bg-cover bg-left bg-no-repeat" style={{ backgroundImage: "url('/relocating-hero.webp')" }}>
        <div className="mx-auto flex min-h-[520px] max-w-[1440px] items-center justify-center px-4 py-14 sm:min-h-[600px] sm:px-6 lg:px-10">
          <div className="w-full max-w-3xl text-center">
            <div className="rounded-xl bg-white/75 px-6 py-8 backdrop-blur-sm sm:px-10">
              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl md:text-6xl">Relocating for work?</h1>
              <p className="mx-auto mt-4 max-w-xl text-lg text-slate-800 sm:text-xl">Search homes where you are going, with the local jobs on the same page.</p>
            </div>
            <div className="mt-7 text-left">
              <div className="flex gap-1">
                <Link href="/relocating?listing_type=sale" className={`rounded-t-xl px-5 py-2.5 text-sm font-semibold ${buy && !ai ? 'bg-white text-[#124E50]' : 'bg-white/60 text-slate-800 hover:bg-white/80'}`}>Buy</Link>
                <Link href="/relocating" className={`rounded-t-xl px-5 py-2.5 text-sm font-semibold ${!buy && !ai ? 'bg-white text-[#124E50]' : 'bg-white/60 text-slate-800 hover:bg-white/80'}`}>Rent</Link>
                <Link href="/relocating?ai=1" className={`inline-flex items-center gap-1.5 rounded-t-xl px-5 py-2.5 text-sm font-semibold ${ai ? 'bg-white text-[#124E50]' : 'bg-white/60 text-slate-800 hover:bg-white/80'}`}><Sparkles className="h-4 w-4" />AI search</Link>
              </div>
              {ai ? <AiBox kind="relocating" defaultType="rent" /> : (
              <form action="/properties" method="get" className="flex flex-col gap-3 rounded-b-2xl rounded-tr-2xl bg-white p-3 shadow-xl shadow-slate-900/20 sm:flex-row">
                <input type="hidden" name="relocating" value="1" />
                <input type="hidden" name="listing_type" value={buy ? 'sale' : 'rent'} />
                <input name="location" required maxLength={80} placeholder="Town, city or postcode" aria-label="Where are you moving to" className="w-full flex-1 rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10" />
                <button className="rounded-xl bg-teal-600 px-8 py-3 font-semibold text-white shadow-md transition hover:bg-teal-700">Search homes and jobs</button>
              </form>)}
            </div>
          </div>
        </div>
      </section>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-600">Jobs only appear when you search this way, so normal searches stay clear.</p>
        <p className="mt-2 text-xs text-slate-500">Job listings come from Reed, and applications are made on reed.co.uk. Homeverb does not recommend any employer.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
