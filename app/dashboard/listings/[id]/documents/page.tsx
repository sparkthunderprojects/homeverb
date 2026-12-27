export const runtime = 'edge';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { DocPack } from '@/components/dashboard/doc-pack';
import { SITE_URL } from '@/lib/site';

export const metadata = { title: 'Document pack', robots: { index: false } };

export default async function DocumentsPage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: p } = await supabase.from('properties').select('id, address_line_1, town, postcode').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle();
  if (!p) notFound();
  const [{ data: docs }, { data: link }] = await Promise.all([
    supabase.from('property_documents').select('id, name, path, size_bytes, shared, created_at').eq('property_id', p.id).order('created_at'),
    supabase.from('property_doc_links').select('token, enabled').eq('property_id', p.id).maybeSingle(),
  ]);
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link href={`/dashboard/listings/${p.id}`} className="text-sm text-teal-700 hover:underline">Back to listing</Link>
        <h1 className="ag-display mt-1 text-4xl font-semibold text-slate-900">Document pack</h1>
        <p className="mt-1 mb-5 text-sm text-slate-600">{[p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ')}. Keep the certificates and plans for this home in one place and share them with one link.</p>
        <DocPack agencyId={au.agent_id} propertyId={p.id} docs={(docs as any[]) || []} token={link?.token ?? null} enabled={!!link?.enabled} siteUrl={SITE_URL} />
      </main>
    </div>
  );
}
