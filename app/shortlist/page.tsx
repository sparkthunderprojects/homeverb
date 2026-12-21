export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ShortlistHome } from '@/components/shortlist/shortlist-home';

export const metadata: Metadata = { title: 'My shortlist | Homeverb', description: 'Keep your favourite homes in one place with your own rating and notes.' };

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">My shortlist</h1>
        <p className="mb-8 mt-2 max-w-2xl text-slate-600">Put the homes you are seriously considering in one place, rate them out of 5 and jot down notes before you book viewings.</p>
        <ShortlistHome />
      </main>
      <PublicFooter />
    </div>
  );
}
