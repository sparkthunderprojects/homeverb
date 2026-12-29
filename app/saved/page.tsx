export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SavedList } from '@/components/property/saved-list';

export const metadata: Metadata = { title: 'Saved homes | Homeverb', robots: { index: false } };

export default function SavedPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-slate-900">Saved homes</h1>
        <SavedList />
      </main>
      <PublicFooter />
    </div>
  );
}
