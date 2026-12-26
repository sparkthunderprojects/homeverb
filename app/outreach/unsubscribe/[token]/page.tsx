export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { UnsubscribeButton } from '@/components/outreach/unsubscribe-button';

export const metadata: Metadata = { title: 'Stop emails from Homeverb', robots: { index: false, follow: false } };

export default function OutreachUnsubscribe({ params }: { params: { token: string } }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-xl px-4 py-14">
        <h1 className="text-2xl font-bold text-slate-900">Stop emails from Homeverb</h1>
        <p className="mt-2 text-slate-600">Press the button and we will not email this address about Homeverb again.</p>
        <UnsubscribeButton token={params.token} />
      </main>
      <PublicFooter />
    </div>
  );
}
