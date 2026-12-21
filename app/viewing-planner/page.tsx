export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ViewingPlanner } from '@/components/tools/viewing-planner';

export const metadata: Metadata = { title: 'Viewing day planner | Homeverb', description: 'Turn your saved homes into a viewing-day route with times and a map link.' };

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">Viewing day planner</h1>
        <p className="mb-8 mt-2 max-w-2xl text-slate-600">Pick the saved homes you want to see, set a start time and we&apos;ll suggest an order and a timetable, with a map route you can open on your phone.</p>
        <ViewingPlanner />
      </main>
      <PublicFooter />
    </div>
  );
}
