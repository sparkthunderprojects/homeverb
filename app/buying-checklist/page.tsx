export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { BuyingChecklist } from '@/components/tools/buying-checklist';

export const metadata: Metadata = { title: 'Home buying checklist | Homeverb', description: 'A step-by-step checklist for buying a home, from budget to moving day. Tick things off as you go.' };

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">Home buying checklist</h1>
        <p className="mb-8 mt-2 max-w-2xl text-slate-600">Tick off each stage as you go, from working out your budget to collecting the keys.</p>
        <BuyingChecklist />
      </main>
      <PublicFooter />
    </div>
  );
}
