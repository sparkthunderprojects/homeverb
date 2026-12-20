export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AdminLoginForm } from '@/components/auth/admin-login-form';

export default async function AdminLoginPage({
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
    redirect('/');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Admin Portal
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Restricted access — platform administrators only
          </p>
        </div>
        <AdminLoginForm
          error={searchParams.error}
          redirectPath={searchParams.redirect}
        />
      </div>
    </div>
  );
}
