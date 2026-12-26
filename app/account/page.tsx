export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { PropertyStrip } from '@/components/property/property-strip';
import { AccountPanels } from '@/components/auth/account-panels';

export const metadata: Metadata = { title: 'My account | Homeverb', robots: { index: false, follow: false } };

export default async function AccountPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login?redirect=/account');

  const [saved, searches, enq, agentUser, admin] = await Promise.all([
    supabase.from('user_saved').select('property_id').eq('user_id', user.id).order('created_at', { ascending: false }).limit(60),
    supabase.rpc('my_saved_searches'),
    supabase.rpc('my_enquiries'),
    supabase.from('agent_users').select('id').eq('id', user.id).maybeSingle(),
    supabase.from('platform_admins').select('id').eq('id', user.id).maybeSingle(),
  ]);
  const savedIds = (saved.data || []).map((r: any) => r.property_id as string);
  const enqRows: any[] = (enq.data as any[]) || [];
  const pids = Array.from(new Set(enqRows.map((e) => e.property_id).filter(Boolean)));
  const { data: ps } = pids.length ? await supabase.from('properties').select('id,address_line_1,town,postcode').in('id', pids) : { data: [] as any[] };
  const label = new Map((ps || []).map((p: any) => [p.id, [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ')]));
  const enquiries = enqRows.map((e) => ({ ...e, propertyLabel: label.get(e.property_id) || 'a listing' }));

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">My account</h1>
        <p className="mt-1 text-slate-600">{user.email}</p>
        <p className="mt-3 text-sm"><Link href="/my-move" className="font-semibold text-teal-700 hover:underline">Open My move</Link> <span className="text-slate-500">for your offers, viewings, saved homes and list in one place.</span></p>
        {(agentUser.data || admin.data) && (
          <p className="mt-3 text-sm text-slate-600">
            {agentUser.data && <Link href="/dashboard/listings" className="mr-4 font-semibold text-teal-700 hover:underline">Go to your agent dashboard</Link>}
            {admin.data && <Link href="/admin" className="font-semibold text-teal-700 hover:underline">Go to admin</Link>}
          </p>
        )}
        <AccountPanels name={(user.user_metadata?.full_name as string) || ''} email={user.email || ''} searches={(searches.data as any[]) || []} enquiries={enquiries} />
        <section className="mt-10">
          {savedIds.length > 0
            ? <PropertyStrip ids={savedIds} title={`Saved homes (${savedIds.length})`} />
            : <><h2 className="text-lg font-bold text-slate-900">Saved homes</h2><p className="mt-1 text-sm text-slate-600">Tap the heart on a listing to save it. Homes you save while signed in follow you to any device.</p></>}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
