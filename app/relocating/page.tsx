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
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Relocating for work?</h1>
        <p className="mt-3 text-slate-600">Tell us where you are going. You will see homes to buy or rent there, with the local jobs on the same page. Jobs only appear when you search this way, so normal searches stay clear.</p>
        <form action="/properties" method="get" className="mt-8 grid gap-4 border-y border-slate-200 py-6">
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
        <p className="mt-4 text-xs text-slate-500">Job listings come from Reed, and applications are made on reed.co.uk. Homeverb does not recommend any employer.</p>
      </main>
    </div>
  );
}
