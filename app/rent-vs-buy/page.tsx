export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { RentVsBuy } from '@/components/tools/rent-vs-buy';

export const metadata: Metadata = { title: 'Rent or buy? Calculator | Homeverb', description: 'Compare the cost of renting with buying over the years you expect to stay, with assumptions you can change.' };

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">Rent or buy?</h1>
        <p className="mb-8 mt-2 max-w-2xl text-slate-600">Compare what renting and buying would cost over the time you expect to stay. Change the assumptions to see how sensitive the answer is.</p>
        <RentVsBuy />
      </main>
      <PublicFooter />
    </div>
  );
}
