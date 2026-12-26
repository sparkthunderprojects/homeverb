export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ManageFirmForm, type ManagedFirm } from '@/components/conveyancers/manage-form';

export const metadata: Metadata = { title: 'Manage your firm | Homeverb', robots: { index: false, follow: false } };

export default async function ManageFirmsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login?redirect=/conveyancers/manage');
  const { data: links } = await supabase.from('conveyancer_users').select('conveyancer_id').eq('user_id', user.id);
  const ids = (links || []).map((l: any) => l.conveyancer_id as string);
  const { data: firms } = ids.length ? await supabase.from('conveyancers').select('id,name,slug,phone,website,email_public,description,services,areas').in('id', ids).order('name') : { data: [] as any[] };
  const { data: claims } = await supabase.from('conveyancer_claims').select('id,status,conveyancers(name)').eq('user_id', user.id).eq('status', 'pending');
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage your firm</h1>
        <p className="mb-5 mt-1 text-sm text-slate-600">Signed in as {user.email}.</p>
        {(claims || []).length > 0 && (
          <div className="mb-5 border border-slate-200 bg-white p-4 text-sm text-slate-700" style={{ borderRadius: 3 }}>
            <p className="font-semibold text-slate-900">Waiting for review</p>
            <ul className="mt-1 list-disc pl-5">{(claims as any[]).map((c) => <li key={c.id}>{c.conveyancers?.name || 'A firm'}</li>)}</ul>
          </div>
        )}
        {(firms || []).length === 0 ? (
          <div className="border border-slate-200 bg-white p-5 text-sm text-slate-700" style={{ borderRadius: 3 }}>
            <p>You do not manage any firms yet. Find your firm in the <Link href="/conveyancers" className="font-semibold text-teal-700 hover:underline">list</Link> and choose &quot;Claim this page&quot;.</p>
          </div>
        ) : (
          <div className="space-y-5">{(firms as ManagedFirm[]).map((f) => <ManageFirmForm key={f.id} firm={f} />)}</div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
