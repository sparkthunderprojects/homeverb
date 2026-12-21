export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { BuyToLet } from '@/components/tools/buy-to-let';

export const metadata: Metadata = { title: 'Buy-to-let calculator | Homeverb', description: 'Work out yield, monthly cash flow and return on cash for a buy-to-let, including the extra stamp duty.' };

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">Buy-to-let calculator</h1>
        <p className="mb-8 mt-2 max-w-2xl text-slate-600">Work out the yield and monthly cash flow on a rental property, including the higher stamp duty rate for additional homes.</p>
        <BuyToLet />
      </main>
      <PublicFooter />
    </div>
  );
}
