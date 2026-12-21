export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { AffordabilityTool } from '@/components/tools/affordability-tool';

export const metadata: Metadata = { title: 'What can I afford? Affordability search | Homeverb', description: 'Enter your income and deposit to see a realistic budget, then search only the homes you could get a mortgage for.' };

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">What can I afford?</h1>
        <p className="mb-8 mt-2 max-w-2xl text-slate-600">Enter your income and deposit and we&apos;ll show a realistic budget, then search homes up to that price.</p>
        <AffordabilityTool />
      </main>
      <PublicFooter />
    </div>
  );
}
