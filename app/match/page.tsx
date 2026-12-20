export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { MatchQuiz } from '@/components/match/match-quiz';

export const metadata: Metadata = {
  title: 'Home match quiz | Homeverb',
  description: 'Tell us your budget and must-haves and we rank homes by how well they fit, with the reasons.',
};

export default function MatchPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Find your match</h1>
        <p className="mb-6 mt-2 text-slate-600">Answer a few questions. We score every home and show why it fits.</p>
        <MatchQuiz />
      </main>
      <PublicFooter />
    </div>
  );
}
