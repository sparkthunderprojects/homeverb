export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';

export const metadata: Metadata = {
  title: 'Relocating for work: find a home and see local jobs',
  description: 'Moving to a new area for work? Search homes to buy or rent where you are going, with the local jobs market beside them.',
  alternates: { canonical: '/relocating' },
};

export default function RelocatingPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <section aria-label="Search homes and jobs where you are moving" className="relative bg-[#e4edf9] bg-cover bg-left bg-no-repeat" style={{ backgroundImage: "url('/relocating-hero.webp')" }}>
        <div className="mx-auto flex min-h-[420px] max-w-7xl items-center px-4 py-24 sm:px-6 lg:min-h-[600px] lg:justify-end lg:px-10 lg:py-16">
          <div className="w-full max-w-xl rounded-[3px] bg-white/90 p-6 shadow-sm backdrop-blur sm:p-8">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Relocating for work?</h1>
            <p className="mt-3 text-slate-700">Tell us where you are going. You will see homes to buy or rent there, with the local jobs on the same page. Jobs only appear when you search this way, so normal searches stay clear.</p>
            <form action="/properties" method="get" className="mt-6 grid gap-4">
              <input type="hidden" name="relocating" value="1" />
              <label className="text-sm font-medium text-slate-800">Town, city or postcode
                <input name="location" required maxLength={80} placeholder="For example Leeds or LS6" className="mt-1 w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2.5 text-base" />
              </label>
              <fieldset className="flex gap-6 text-sm text-slate-800">
                <label className="flex items-center gap-2"><input type="radio" name="listing_type" value="rent" defaultChecked /> To rent</label>
                <label className="flex items-center gap-2"><input type="radio" name="listing_type" value="sale" /> To buy</label>
              </fieldset>
              <button type="submit" className="w-fit rounded-[3px] bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white">Search homes and jobs</button>
            </form>
          </div>
        </div>
      </section>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <p className="text-xs text-slate-500">Job listings come from Reed, and applications are made on reed.co.uk. Homeverb does not recommend any employer.</p>
      </main>
    </div>
  );
}
