export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const redirectPath = (formData.get('redirect') as string) || '/dashboard/listings';

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    const url = new URL('/dashboard/login', request.url);
    url.searchParams.set('error', 'Invalid email or password');
    return NextResponse.redirect(url, { status: 302 });
  }

  // Verify this user is actually an agent
  const { data: agentUser } = await supabase
    .from('agent_users')
    .select('id')
    .eq('id', data.user.id)
    .maybeSingle();

  if (!agentUser) {
    // Not an agent — sign out and redirect with error
    await supabase.auth.signOut();
    const url = new URL('/dashboard/login', request.url);
    url.searchParams.set('error', 'This account is not registered as an agent');
    return NextResponse.redirect(url, { status: 302 });
  }

  const url = new URL(redirectPath, request.url);
  return NextResponse.redirect(url, { status: 302 });
}
