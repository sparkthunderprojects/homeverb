export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const name = formData.get('name') as string;
  const agency = (formData.get('agency') as string) || '';
  const phone = formData.get('phone') as string;

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name, phone, role: 'agent' },
      emailRedirectTo: `${new URL(request.url).origin}/api/auth/callback?next=${encodeURIComponent('/dashboard/claim' + (/^[0-9a-f-]{36}$/i.test(agency) ? `?agency=${agency}` : ''))}`,
    },
  });

  if (error || !data.user) {
    const url = new URL('/dashboard/signup', request.url);
    url.searchParams.set('error', error?.message || 'Sign up failed');
    return NextResponse.redirect(url, { status: 302 });
  }

  // Sign in the user
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    const url = new URL('/dashboard/login', request.url);
    url.searchParams.set('error', 'Account created. Confirm your email, then sign in to find your agency.');
    return NextResponse.redirect(url, { status: 302 });
  }

  const url = new URL('/dashboard/claim', request.url);
  if (/^[0-9a-f-]{36}$/i.test(agency)) url.searchParams.set('agency', agency);
  return NextResponse.redirect(url, { status: 302 });
}
