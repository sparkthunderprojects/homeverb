export const runtime = 'edge';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { OpenSignIn } from '@/components/dashboard/open-signin';

export const metadata = { title: 'Open viewing sign-in', robots: { index: false } };

export default async function SignInPage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: p } = await supabase.from('properties').select('address_line_1, town').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle();
  if (!p) notFound();
  const { data: ag } = await supabase.from('agents').select('name').eq('id', au.agent_id).maybeSingle();
  return (
    <div className="min-h-screen bg-white">
      <OpenSignIn agencyId={au.agent_id} propertyId={params.id} address={[p.address_line_1, p.town].filter(Boolean).join(', ')} agencyName={ag?.name || 'the agent'} />
      <p className="mt-6 text-center text-xs text-slate-400"><Link href={`/dashboard/listings/${params.id}`} className="underline">Agent: leave sign-in screen</Link></p>
    </div>
  );
}
