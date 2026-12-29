export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/login-form';
import { AuthShell, authLink } from '@/components/pro/auth-shell';

export default async function LoginPage({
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
    const want = searchParams.redirect || '';
    redirect(want.startsWith('/') && !want.startsWith('//') ? want : '/account');
  }

  const forFirm = (searchParams.redirect || '').startsWith('/conveyancers');
  return (
    <AuthShell
      audience={forFirm ? 'conveyancers' : 'general'}
      title={forFirm ? 'Sign in' : 'Sign in to your account'}
      subtitle={forFirm ? "Manage your firm's profile and the enquiries sent to it." : 'Welcome back to Homeverb.'}
      footer={forFirm ? (
        <>
          <p className="font-semibold text-slate-900">Not listed yet?</p>
          <p><a href="/conveyancers/join" className={authLink}>Join the directory</a></p>
          <p>Already have an account but no firm yet? <a href="/signup" className={authLink}>Create one</a></p>
        </>
      ) : (
        <p className="text-center">Don&apos;t have an account? <a href="/signup" className={authLink}>Sign up</a></p>
      )}
    >
      <LoginForm error={searchParams.error} redirectPath={searchParams.redirect} />
    </AuthShell>
  );
}
