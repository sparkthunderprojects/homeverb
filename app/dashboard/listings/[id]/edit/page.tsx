export const runtime = 'edge';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { EditListingForm } from '@/components/agents/edit-listing-form';

export default async function EditListingPage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: p } = await supabase.from('properties').select('*, property_images(id,url,position)').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle();
  if (!p) notFound();
  const { data: profiles } = await supabase.from('agent_profiles').select('id, full_name').eq('agency_id', au.agent_id).order('full_name');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Edit listing</h1>
        <p className="mb-6 text-sm text-slate-600">{p.address_line_1}, {p.town} {p.postcode}</p>
        <EditListingForm property={p} images={(p.property_images || []).slice().sort((a: any, b: any) => a.position - b.position)} agencyId={au.agent_id} profiles={profiles || []} />
      </main>
    </div>
  );
}
