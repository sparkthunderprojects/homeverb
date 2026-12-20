export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();

  const formData = await request.formData().catch(() => null);
  const redirectPath = (formData?.get('redirect') as string) || '/';

  const url = new URL(redirectPath, request.url);
  return NextResponse.redirect(url, { status: 302 });
}
