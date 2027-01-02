export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${new URL(request.url).origin}/api/auth/callback?next=/account` },
  });

  if (error || !data.user) {
    const url = new URL('/signup', request.url);
    url.searchParams.set('error', error?.message || 'Sign up failed');
    return NextResponse.redirect(url, { status: 302 });
  }

  // Sign in the user immediately after signup
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    const url = new URL('/login', request.url);
    url.searchParams.set('error', 'Account created. Please log in.');
    return NextResponse.redirect(url, { status: 302 });
  }

  const url = new URL('/', request.url);
  return NextResponse.redirect(url, { status: 302 });
}
