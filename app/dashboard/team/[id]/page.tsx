export const runtime = 'edge';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ProfileForm } from '@/components/agents/profile-form';

export default async function EditProfilePage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: profile }, { data: branches }] = await Promise.all([
    supabase.from('agent_profiles').select('*').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle(),
    supabase.from('branches').select('id, name').eq('agency_id', au.agent_id).order('name'),
  ]);
  if (!profile) notFound();
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">Edit {profile.full_name}</h1>
        <ProfileForm agencyId={au.agent_id} userId={user.id} branches={branches || []} profile={profile} />
      </main>
    </div>
  );
}
