export const runtime = 'edge';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';
import { splitPostcode } from '@/lib/postcodes';

export const metadata: Metadata = {
  title: 'Postcode search: homes, sold prices, agents and more | Homeverb',
  description: 'Type a UK postcode to see homes for sale and to rent, sold prices, nearby estate agents and conveyancers, council tax, broadband, stations and schools in one place.',
  alternates: { canonical: `${SITE_URL}/postcode` },
};

export default function PostcodeSearch({ searchParams }: { searchParams: { pc?: string } }) {
  const s = splitPostcode(searchParams.pc || '');
  if (s) redirect(`/postcode/${s.out}${s.inn}`);
  const bad = Boolean((searchParams.pc || '').trim());
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Postcode search</h1>
        <p className="mt-2 text-slate-600">Everything Homeverb has for one postcode: homes for sale and to rent, sold prices, nearby estate agents and conveyancers, council tax, broadband, stations and schools.</p>
        <form action="/postcode" className="mt-5 flex gap-2">
          <input name="pc" defaultValue={searchParams.pc || ''} placeholder="e.g. RG14 5AB" aria-label="Postcode" className="w-full max-w-xs border border-slate-300 bg-white px-3 py-2 text-sm" style={{ borderRadius: 3 }} />
          <button className="bg-[#124E50] px-4 py-2 text-sm font-semibold text-white" style={{ borderRadius: 3 }}>Search</button>
        </form>
        {bad && <p className="mt-3 text-sm text-red-700">Please enter a full UK postcode, for example RG14 5AB.</p>}
      </main>
      <PublicFooter />
    </div>
  );
}
