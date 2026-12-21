export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/login-form';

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

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Homeverb
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to your account
          </p>
        </div>
        <LoginForm
          error={searchParams.error}
          redirectPath={searchParams.redirect}
        />
        <p className="mt-6 text-center text-sm text-slate-600">
          Don't have an account?{' '}
          <a
            href="/signup"
            className="font-medium text-slate-900 underline underline-offset-4 hover:text-slate-700"
          >
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
}
