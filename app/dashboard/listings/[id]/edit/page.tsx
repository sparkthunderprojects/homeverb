export const runtime = 'edge';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { EditListingForm } from '@/components/agents/edit-listing-form';
import { StudentListingForm } from '@/components/student/student-listing-form';
import { CommercialListingForm } from '@/components/commercial/commercial-listing-form';
import Link from 'next/link';
import { matchesAlert } from '@/lib/alert-match';

export default async function EditListingPage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: p } = await supabase.from('properties').select('*, property_images(id,url,position), property_rooms(*)').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle();
  if (!p) notFound();
  if (p.market === 'commercial') {
    const { data: cprofiles } = await supabase.from('agent_profiles').select('id, full_name').eq('agency_id', au.agent_id).order('full_name');
    return (
      <div className="min-h-screen bg-slate-50">
        <AgentNav userEmail={user.email || ''} />
        <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Edit commercial listing</h1>
          <p className="mb-6 text-sm text-slate-600">{p.address_line_1}, {p.town} {p.postcode}</p>
          <CommercialListingForm property={p} images={(p.property_images || []).slice().sort((a: any, b: any) => a.position - b.position)} agencyId={au.agent_id} profiles={cprofiles || []} />
        </main>
      </div>
    );
  }
  if (p.student_let) {
    const { data: sa } = await supabase.from('agents').select('pbsa').eq('id', au.agent_id).maybeSingle();
    return (
      <div className="min-h-screen bg-slate-50">
        <AgentNav userEmail={user.email || ''} />
        <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Edit student listing</h1>
          <p className="mb-6 text-sm text-slate-600">{p.address_line_1}, {p.town} {p.postcode}</p>
          <StudentListingForm property={p} rooms={(p.property_rooms || []).slice().sort((a: any, b: any) => a.sort - b.sort)} images={(p.property_images || []).slice().sort((a: any, b: any) => a.position - b.position)} agencyId={au.agent_id} pbsaEnabled={!!sa?.pbsa} />
        </main>
      </div>
    );
  }
  const { data: alerts } = p.status === 'available' ? await supabase.rpc('alert_match_params') : { data: [] as any[] };
  const waiting = ((alerts as { params: string }[]) || []).filter((a) => matchesAlert(p, a.params || '')).length;
  const { data: profiles } = await supabase.from('agent_profiles').select('id, full_name').eq('agency_id', au.agent_id).order('full_name');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Edit listing</h1>
        <p className="mb-6 text-sm text-slate-600">{p.address_line_1}, {p.town} {p.postcode}</p>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y py-3 text-sm ag-rule">
          <p className="text-slate-700">{p.status === 'available' ? (waiting > 0 ? <><span className="font-semibold text-slate-900">{waiting} saved search{waiting === 1 ? '' : 'es'}</span> on Homeverb match this home.</> : 'No saved searches match this home yet. Buyers who save a search are emailed when a match is listed.') : 'Saved-search matches show for homes that are available.'}</p>
          <span className="flex flex-wrap gap-4"><Link href={`/dashboard/listings/${p.id}/matches`} className="font-semibold text-teal-800 underline-offset-4 hover:underline">Matching applicants</Link><Link href={`/dashboard/listings/${p.id}/brochure`} className="font-semibold text-teal-800 underline-offset-4 hover:underline">Brochure and posts</Link><Link href={`/dashboard/listings/${p.id}/report`} className="font-semibold text-teal-800 underline-offset-4 hover:underline">Vendor report</Link></span>
        </div>
        <EditListingForm property={p} images={(p.property_images || []).slice().sort((a: any, b: any) => a.position - b.position)} agencyId={au.agent_id} profiles={profiles || []} />
      </main>
    </div>
  );
}
