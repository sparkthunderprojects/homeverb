export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ValuationWizard } from '@/components/agents/valuation-wizard';

export const metadata: Metadata = {
  title: 'Ask local estate agents for a free valuation | Homeverb',
  description: 'Choose up to five local estate agents and ask each for a free valuation of your home. No cost and no obligation.',
  alternates: { canonical: '/valuation' },
};

export default function ValuationPage({ searchParams }: { searchParams: { pc?: string; intent?: string; price?: string; rent?: string } }) {
  const price = Number(searchParams.price), rent = Number(searchParams.rent);
  const rentCheck = searchParams.intent === 'rent' && price > 0 && rent > 0 && price < 1e9 && rent < 1e7 ? { price, rent } : undefined;
  const pc = (searchParams.pc || '').replace(/[^A-Za-z0-9 ]/g, '').slice(0, 8);
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold text-slate-900">{rentCheck ? 'Ask local agents to check your rental figures' : 'Ask local agents for a free valuation'}</h1>
        <p className="mt-2 max-w-2xl text-slate-600">{rentCheck ? 'Choose up to five agents near the property. Each gets the price and rent from your calculator and tells you what rent they would expect and what they charge to let it. ' : 'Choose up to five estate agents near you. Each gets your details and contacts you to arrange a visit. '} There is no cost and no obligation, and you choose who hears from you.</p>
        <div className="mt-8"><ValuationWizard initialPostcode={pc} rentCheck={rentCheck} /></div>
      </main>
      <PublicFooter />
    </div>
  );
}
