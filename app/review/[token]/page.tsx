export const runtime = 'edge';
import type { Metadata } from 'next';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ReviewForm } from '@/components/agents/review-form';

export const metadata: Metadata = { title: 'Leave a review | Homeverb', robots: { index: false, follow: false } };

export default async function ReviewPage({ params }: { params: { token: string } }) {
  const token = /^[a-f0-9]{20,64}$/.test(params.token) ? params.token : '';
  let info: any = null;
  if (token) {
    const { data } = await createPublicClient().rpc('review_invite_info', { p_token: token });
    info = Array.isArray(data) ? data[0] : data;
  }
  return (
    <div className="min-h-screen bg-white">
      <PublicNav />
      <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        {!info || !info.valid ? (
          <>
            <h1 className="text-3xl font-bold text-slate-900">This review link has expired</h1>
            <p className="mt-3 text-slate-600">Each link works once and lasts 60 days. If you would still like to leave a review, ask the agency to send you a new one.</p>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Review {info.profile_name ? `${info.profile_name} at ` : ''}{info.agency_name}</h1>
            <p className="mt-3 text-slate-600">Your review appears on their Homeverb page. The agency can reply to it but cannot change or remove it.</p>
            <ReviewForm token={token} agencyName={info.agency_name} personName={info.profile_name} />
          </>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
