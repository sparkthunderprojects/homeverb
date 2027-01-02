export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Where the link in a confirmation email lands. It swaps the code in the link for a signed-in session,
 * then sends the person on to `next` (a path on this same site). Lives under /api so it stays on whichever
 * host the person signed up on (agents., brokers. or the main site) and the sign-in cookie matches.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const nextRaw = url.searchParams.get('next') || '/';
  const next = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/';
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin), { status: 302 });
  }
  const login = next.startsWith('/dashboard') ? '/dashboard/login' : next.startsWith('/broker') ? '/broker/login' : '/login';
  const back = new URL(login, url.origin);
  back.searchParams.set('error', 'That link has expired or was already used. Sign in with your email and password.');
  return NextResponse.redirect(back, { status: 302 });
}
