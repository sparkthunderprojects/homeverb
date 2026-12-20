export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AgentSignupForm } from '@/components/auth/agent-signup-form';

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Agent Sign Up
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Create an account, then find your agency and claim it, or add it if it isn't listed.
          </p>
        </div>
        <AgentSignupForm error={searchParams.error} agency={searchParams.agency} />
        <p className="mt-6 text-center text-sm text-slate-600">
          Already an agent?{' '}
          <a
            href="/dashboard/login"
            className="font-medium text-slate-900 underline underline-offset-4 hover:text-slate-700"
          >
            Sign in
          </a>
        </p>
      </div>
    </div>
  );
}
