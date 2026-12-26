export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ConveyancerJoinForm } from '@/components/conveyancers/join-form';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = { title: 'Add your conveyancing firm | Homeverb', description: 'List your conveyancing firm on Homeverb so people can contact you.', alternates: { canonical: `${SITE_URL}/conveyancers/join` } };

export default function Join() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <nav className="mb-4 text-sm text-slate-500"><Link href="/conveyancers" className="hover:underline">Conveyancers</Link> / Add your firm</nav>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Add your firm</h1>
        <p className="mb-5 mt-2 max-w-2xl text-slate-600">Tell us about your firm and it will be listed once we have checked your regulator number. People contact you directly using the details you choose to show. Homeverb does not rank or recommend firms.</p>
        <ConveyancerJoinForm />
      </main>
      <PublicFooter />
    </div>
  );
}
