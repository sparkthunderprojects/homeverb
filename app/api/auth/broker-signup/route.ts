export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const { email, password } = (await request.json()) as { email?: string; password?: string };
    if (!email || !password || password.length < 8) return NextResponse.json({ error: 'Enter an email and a password of at least 8 characters.' }, { status: 400 });
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { role: 'broker' }, emailRedirectTo: `${new URL(request.url).origin}/api/auth/callback?next=/broker/dashboard` } });
    if (error || !data.user) return NextResponse.json({ error: error?.message || 'Sign up failed' }, { status: 400 });
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) return NextResponse.json({ confirm: true });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
