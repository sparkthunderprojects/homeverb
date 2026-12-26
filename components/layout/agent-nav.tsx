import { AgentTopBar } from '@/components/dashboard/top-bar';
import { DashboardSidebar } from '@/components/dashboard/sidebar';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Sidebar + slim top bar for every signed-in agent page. */
export async function AgentNav({ userEmail }: { userEmail: string }) {
  let name = 'Your agency';
  let branch: string | null = null;
  let logoUrl: string | null = null;
  const badges: Record<string, number> = {};
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
      if (au) {
        const [{ data: a }, { count: waiting }, { count: vals }, { count: vreq }, { count: offs }, { count: tasksDue }, { count: lettingsDue }] = await Promise.all([
          supabase.from('agents').select('name, branch_name, logo_url').eq('id', au.agent_id).maybeSingle(),
          supabase.from('enquiries').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).is('responded_at', null),
          supabase.from('valuation_requests').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).eq('status', 'new'),
          supabase.from('viewings').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).eq('status', 'requested'),
          supabase.from('offers').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).eq('status', 'new'),
          supabase.from('agent_tasks').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).is('done_at', null).not('due_date', 'is', null).lte('due_date', new Date().toISOString().slice(0, 10)),
          supabase.from('lettings_compliance').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).is('done_at', null).lte('due_on', new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)),
        ]);
        if (a) { name = a.name; branch = a.branch_name; logoUrl = a.logo_url; }
        badges['/dashboard/enquiries'] = waiting || 0;
        badges['/dashboard/valuations'] = vals || 0;
        badges['/dashboard/viewings'] = vreq || 0;
        badges['/dashboard/offers'] = offs || 0;
        badges['/dashboard/tasks'] = tasksDue || 0;
        badges['/dashboard/lettings'] = lettingsDue || 0;
      }
    }
  } catch { /* the shell must never break a page */ }
  return (
    <>
      <DashboardSidebar agencyName={name} branch={branch} logoUrl={logoUrl} badges={badges} />
      <AgentTopBar userEmail={userEmail} />
    </>
  );
}
