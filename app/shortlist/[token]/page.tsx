export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ShortlistView } from '@/components/shortlist/shortlist-view';

export const metadata: Metadata = { title: 'Shortlist | Homeverb', robots: { index: false, follow: false } };

export default function Page({ params }: { params: { token: string } }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8"><ShortlistView token={params.token} /></main>
      <PublicFooter />
    </div>
  );
}
