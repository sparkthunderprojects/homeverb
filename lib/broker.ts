import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Signed-in broker + their firm, or redirect to the right place. */
export async function requireBroker() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/broker/login');
  const { data: bu } = await supabase.from('broker_users').select('broker_id').eq('id', user.id).maybeSingle();
  if (!bu) redirect('/broker/setup');
  const { data: firm } = await supabase.from('brokers').select('*').eq('id', bu.broker_id).maybeSingle();
  if (!firm) redirect('/broker/setup');
  return { supabase, user, firm: firm as any };
}

export { LEAD_STAGES, PURPOSES, RISK_WARNING, fcaRegisterUrl } from '@/lib/broker-constants';
