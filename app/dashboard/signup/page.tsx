export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AgentSignupForm } from '@/components/auth/agent-signup-form';
import { AuthShell, authLink } from '@/components/pro/auth-shell';

export default async function AgentSignupPage({
  searchParams,
}: {
  searchParams: { error?: string; agency?: string };
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: agentUser } = await supabase
      .from('agent_users')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    const { data: adminUser } = await supabase
      .from('platform_admins')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (agentUser) redirect('/dashboard/listings');
    if (adminUser) redirect('/admin');
    redirect('/dashboard/claim');
  }

  return (
    <AuthShell
      mode="signup"
      audience="agents"
      title="Create your account"
      subtitle="Next, find your agency and claim it, or add it if it isn't listed."
      footer={<p>Already registered? <a href="/dashboard/login" className={authLink}>Sign in</a></p>}
    >
      <AgentSignupForm error={searchParams.error} agency={searchParams.agency} />
    </AuthShell>
  );
}
