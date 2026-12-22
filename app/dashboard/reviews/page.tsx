export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ReviewsManager } from '@/components/dashboard/reviews-manager';

export default async function ReviewsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: rv }, { data: pp }] = await Promise.all([
    supabase.from('agency_reviews').select('id, rating, body, reviewer_name, kind, reply, created_at, profile_id').eq('agency_id', au.agent_id).eq('status', 'published').order('created_at', { ascending: false }).limit(100),
    supabase.from('agent_profiles').select('id, full_name').eq('agency_id', au.agent_id).order('full_name'),
  ]);
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1100px] px-5 py-10 sm:px-8 lg:px-10">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Customer reviews</h1>
        <p className="mb-8 mt-2 max-w-2xl text-slate-600">Reviews are the first thing sellers and landlords read. Each one comes from a link you send, so every review is from someone you invited.</p>
        <ReviewsManager reviews={(rv || []) as any} people={((pp || []) as any[]).map((p) => ({ id: p.id, name: p.full_name }))} base="https://homeverb.co.uk" />
      </main>
    </div>
  );
}
