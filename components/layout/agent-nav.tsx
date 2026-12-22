import Link from 'next/link';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { ThemeToggle } from '@/components/agents/agent-theme';
import { DashboardSidebar } from '@/components/dashboard/sidebar';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Plus } from 'lucide-react';

/** Sidebar + slim top bar for every signed-in agent page. */
export async function AgentNav({ userEmail }: { userEmail: string }) {
  let name = 'Your agency';
  let branch: string | null = null;
  const badges: Record<string, number> = {};
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
      if (au) {
        const [{ data: a }, { count: waiting }, { count: vals }] = await Promise.all([
          supabase.from('agents').select('name, branch_name').eq('id', au.agent_id).maybeSingle(),
          supabase.from('enquiries').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).is('responded_at', null),
          supabase.from('valuation_requests').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).eq('status', 'new'),
        ]);
        if (a) { name = a.name; branch = a.branch_name; }
        badges['/dashboard/enquiries'] = waiting || 0;
        badges['/dashboard/valuations'] = vals || 0;
      }
    }
  } catch { /* the shell must never break a page */ }
  return (
    <>
      <DashboardSidebar agencyName={name} branch={branch} badges={badges} />
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <p className="hidden text-xs text-slate-500 sm:block">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/dashboard/listings/new" className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-3 py-1.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> New listing</Link>
            <ThemeToggle />
            <span className="hidden text-sm text-slate-500 md:block">{userEmail}</span>
            <SignOutButton redirect="/dashboard/login" />
          </div>
        </div>
      </header>
    </>
  );
}
