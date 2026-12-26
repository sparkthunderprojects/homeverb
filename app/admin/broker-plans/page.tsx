export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/layout/admin-nav';
import { BrokerPlansEditor } from '@/components/admin/broker-plans-editor';

export const metadata = { title: 'Broker plans', robots: { index: false } };

export default async function AdminBrokerPlans() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: admin } = await supabase.from('platform_admins').select('id').eq('id', user.id).maybeSingle();
  if (!admin) redirect('/admin/login');
  const { data } = await supabase.from('broker_plans').select('*').order('sort').order('created_at');
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Broker plans</h1>
        <p className="mb-5 mt-1 text-sm text-slate-600">What verified brokers pay to appear in search and in agent referral lists. Nothing is offered until you switch a plan on.</p>
        <BrokerPlansEditor plans={(data as any[]) || []} />
      </main>
    </div>
  );
}
