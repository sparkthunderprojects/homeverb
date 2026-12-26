export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ClaimFirmForm } from '@/components/conveyancers/claim-form';

export const metadata: Metadata = { title: 'Claim your firm | Homeverb', robots: { index: false, follow: false } };

export default async function ClaimFirmPage({ params }: { params: { slug: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: firm } = await supabase.from('conveyancers_public').select('name,slug,town').eq('slug', params.slug).maybeSingle();
  if (!firm) notFound();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/conveyancers/claim/${params.slug}`)}`);
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-xl px-4 py-8 sm:px-6">
        <nav className="mb-4 text-sm text-slate-500"><Link href={`/conveyancers/${firm.slug}`} className="hover:underline">{firm.name}</Link> / Claim</nav>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Claim {firm.name}{firm.town ? `, ${firm.town}` : ''}</h1>
        <p className="mb-5 mt-2 text-sm text-slate-600">Claiming lets you correct the phone number, email, website and description on this page, and say which services and areas you cover. Your firm&apos;s name and regulator number stay as they are on the register. It is free, and Homeverb still does not rank or recommend firms.</p>
        <ClaimFirmForm slug={firm.slug} firm={firm.name} email={user.email || ''} />
      </main>
      <PublicFooter />
    </div>
  );
}
