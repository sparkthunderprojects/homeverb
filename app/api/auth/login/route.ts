export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const wanted = (formData.get('redirect') as string) || '';
  const redirectPath = wanted.startsWith('/') && !wanted.startsWith('//') ? wanted : '/account';

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    const url = new URL('/login', request.url);
    url.searchParams.set('error', 'Invalid email or password');
    return NextResponse.redirect(url, { status: 302 });
  }

  // Check if this user is actually an agent or admin — they should use their own login
  const { data: agentUser } = await supabase
    .from('agent_users')
    .select('id')
    .eq('id', data.user.id)
    .maybeSingle();

  const { data: adminUser } = await supabase
    .from('platform_admins')
    .select('id')
    .eq('id', data.user.id)
    .maybeSingle();

  if (agentUser || adminUser) {
    // Sign out and redirect back with error
    await supabase.auth.signOut();
    const url = new URL('/login', request.url);
    url.searchParams.set('error', 'Please use the correct login page for your account type');
    return NextResponse.redirect(url, { status: 302 });
  }

  const url = new URL(redirectPath, request.url);
  return NextResponse.redirect(url, { status: 302 });
}
