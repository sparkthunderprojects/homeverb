export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { MortgageCalculator } from '@/components/property/mortgage-widget';

export const metadata: Metadata = {
  title: 'Mortgage calculator | Homeverb',
  description: 'Estimate your monthly mortgage payments and stamp duty.',
};

export default function Page({ searchParams }: { searchParams: { price?: string } }) {
  const price = Math.min(50_000_000, Math.max(0, Number(searchParams.price) || 300000));
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-xl px-4 py-8">
        <h1 className="mb-1 text-2xl font-bold text-slate-900">Mortgage calculator</h1>
        <p className="mb-5 text-sm text-slate-600">Work out what a home could cost each month, plus the stamp duty on the purchase.</p>
        <MortgageCalculator initialPrice={price} />
      </main>
      <PublicFooter />
    </div>
  );
}
