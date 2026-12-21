export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ShortlistHome } from '@/components/shortlist/shortlist-home';

export const metadata: Metadata = { title: 'Shared home shortlist | Homeverb', description: 'Share a shortlist of homes with your partner or family. Score and comment on each home together, with no sign-up.' };

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">Shared shortlist</h1>
        <p className="mb-8 mt-2 max-w-2xl text-slate-600">Buying with someone else? Put your favourite homes in one place, score them out of 5 and leave comments, so you can agree on viewings.</p>
        <ShortlistHome />
      </main>
      <PublicFooter />
    </div>
  );
}
