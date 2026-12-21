export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { BrokerSetupForm } from '@/components/broker/setup-form';

export default async function BrokerSetupPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/broker/login');
  const { data: bu } = await supabase.from('broker_users').select('broker_id').eq('id', user.id).maybeSingle();
  if (bu) redirect('/broker/dashboard');
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tell us about your firm</h1>
        <p className="mt-1 text-sm text-slate-600">We check every firm against the FCA Register before it appears on Homeverb. Until then your account works but your profile stays hidden.</p>
        <BrokerSetupForm email={user.email || ''} />
      </div>
    </div>
  );
}
