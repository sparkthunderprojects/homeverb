export const runtime = 'edge';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { MatchList, type Match } from '@/components/dashboard/match-list';
import { formatPrice } from '@/lib/property-utils';
import { SITE_URL } from '@/lib/site';

export const metadata = { title: 'Matching applicants', robots: { index: false } };

export default async function MatchesPage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: p }, { data: a }] = await Promise.all([
    supabase.from('properties').select('id, address_line_1, town, postcode, price, display_price, listing_type, property_type, price_qualifier, bedrooms').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle(),
    supabase.from('agents').select('name').eq('id', au.agent_id).maybeSingle(),
  ]);
  if (!p) notFound();
  const { data: m } = await supabase.rpc('applicant_matches', { p_property: p.id });
  const matches = (Array.isArray(m) ? m : []) as Match[];
  const address = [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ');
  const subject = `New ${p.listing_type === 'rent' ? 'to let' : 'on the market'}: ${p.address_line_1 || address}`;
  const body = `Hello,\n\nWe have just listed ${p.bedrooms ? `a ${p.bedrooms} bedroom ` : 'a '}${p.property_type ? String(p.property_type).replace(/_/g, ' ') : 'home'} at ${address}, ${formatPrice(p as any)}.\n\nDetails and photos: ${SITE_URL}/properties/${p.id}\n\nIf you would like to see it, just reply to this email.\n\n${a?.name || ''}`;
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link href={`/dashboard/listings/${p.id}/edit`} className="text-sm text-teal-800 underline-offset-4 hover:underline">Back to the listing</Link>
        <h1 className="mt-2 ag-display text-3xl font-semibold text-slate-900">Matching applicants</h1>
        <p className="mt-1 mb-5 text-sm text-slate-600">{address}. Active {p.listing_type === 'rent' ? 'tenants' : 'buyers'} in your <Link href="/dashboard/applicants" className="underline">applicant register</Link> whose price, bedrooms and areas fit this home. Applicants with a blank field are treated as open on it.</p>
        {matches.length === 0 ? <p className="text-sm text-slate-500">No one in your register fits this home yet.</p> : <MatchList matches={matches} subject={subject} body={body} />}
      </main>
    </div>
  );
}
