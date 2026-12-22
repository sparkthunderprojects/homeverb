export const runtime = 'edge';
import type { Metadata } from 'next';
import { UnsubscribeButton } from './unsubscribe-button';

export const metadata: Metadata = { title: 'Stop property alerts | Homeverb', robots: { index: false, follow: false } };

export default function UnsubscribePage({ params }: { params: { token: string } }) {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-bold text-slate-900">Stop these property alerts?</h1>
      <p className="mt-2 text-sm text-slate-600">You will no longer get emails for this saved search. Your other alerts are not affected.</p>
      <UnsubscribeButton token={params.token} />
    </main>
  );
}
