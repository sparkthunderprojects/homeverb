export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ViewingPlanner } from '@/components/tools/viewing-planner';

export const metadata: Metadata = { title: 'Viewing day planner | Homeverb', description: 'Turn your saved homes into a viewing-day route with times and a map link.' };

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-100">
      <PublicNav wide />
      <main>
        <ViewingPlanner />
      </main>
      <PublicFooter />
    </div>
  );
}
