export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { LEGAL_PAGES } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Legal | Homeverb',
  description: 'Privacy, cookies, terms, complaints, data sources and accessibility information for Homeverb.',
  alternates: { canonical: '/legal' },
};

export default function LegalIndex() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">Legal</h1>
        <p className="mt-2 text-sm text-slate-600">Everything about how Homeverb works with your information, and the rules for using it.</p>
        <ul className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {LEGAL_PAGES.map((p) => (
            <li key={p.href}>
              <Link href={p.href} className="block p-4 hover:bg-slate-50">
                <span className="font-semibold text-slate-900">{p.title}</span>
                <span className="mt-0.5 block text-sm text-slate-600">{p.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <PublicFooter />
    </div>
  );
}
