export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { StampDutyCalculator } from '@/components/property/stamp-duty-calculator';

export const metadata: Metadata = {
  title: 'Stamp duty calculator | Homeverb',
  description: 'Work out the stamp duty (SDLT) on a property purchase in England.',
};

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-xl px-4 py-8">
        <h1 className="mb-1 text-2xl font-bold text-slate-900">Stamp duty calculator</h1>
        <p className="mb-5 text-sm text-slate-600">England and Northern Ireland rates. Scotland and Wales have their own taxes.</p>
        <StampDutyCalculator />
      </main>
      <PublicFooter />
    </div>
  );
}
