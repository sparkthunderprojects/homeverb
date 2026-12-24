import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Signs the agent in or sends them to log in, and returns what every agent page needs. */
export async function agentPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  return { supabase, user, agencyId: au.agent_id as string };
}
export const addressOf = (p: any) => [p?.address_line_1, p?.town].filter(Boolean).join(', ') || 'Listing';
