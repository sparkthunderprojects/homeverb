export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { HomeverbLogo } from '@/components/brand/logo';
import { SignupForm } from '@/components/auth/signup-form';

export default async function SignupPage({
  searchParams,
}: {
  searchParams: { error?: string };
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
    <div className="flex min-h-screen flex-col items-center bg-white">
      <div className="w-full max-w-[460px] px-4 pt-10 sm:pt-12">
        <a href="/" aria-label="Homeverb home" className="flex justify-center">
          <HomeverbLogo tone="dark" height={34} />
        </a>
        <h1 className="mt-8 text-center text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Create your account</h1>
        <p className="mt-2.5 text-center text-base text-slate-600">Save the homes you like and come back to them any time.</p>
        <div className="mt-6">
          <SignupForm error={searchParams.error} />
        </div>
        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <a href="/login" className="font-semibold text-slate-900 underline underline-offset-4 hover:text-slate-700">Sign in</a>
        </p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/signup-town.webp" alt="" aria-hidden width={2000} height={440} className="mt-auto w-full select-none pt-10" />
    </div>
  );
}
