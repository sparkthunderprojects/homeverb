export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AgentLoginForm } from '@/components/auth/agent-login-form';
import { AuthShell, authLink } from '@/components/pro/auth-shell';

export default async function AgentLoginPage({
  searchParams,
}: {
  searchParams: { error?: string; redirect?: string };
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
      audience="agents"
      title="Sign in"
      subtitle="Manage your listings, enquiries and viewings."
      footer={<>
        <p>New to Homeverb? <a href="/dashboard/signup" className={authLink}>Create an agent account</a></p>
        <p>Mortgage broker? <a href="/broker/login" className={authLink}>Sign in here</a></p>
      </>}
    >
      <AgentLoginForm error={searchParams.error} redirectPath={searchParams.redirect} />
    </AuthShell>
  );
}
