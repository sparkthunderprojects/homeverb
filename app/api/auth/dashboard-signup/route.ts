export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const name = formData.get('name') as string;
  const branchName = formData.get('branch_name') as string;
  const phone = formData.get('phone') as string;

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error || !data.user) {
    const url = new URL('/dashboard/signup', request.url);
    url.searchParams.set('error', error?.message || 'Sign up failed');
    return NextResponse.redirect(url, { status: 302 });
  }

  const userId = data.user.id;

  // Create the agent profile
  const slug = (name || email)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') + '-' + userId.slice(0, 8);

  const { data: agent, error: agentError } = await supabase
    .from('agents')
    .insert({
      name,
      branch_name: branchName || null,
      phone: phone || null,
      email,
      slug,
    })
    .select()
    .single();

  if (agentError || !agent) {
    const url = new URL('/dashboard/signup', request.url);
    url.searchParams.set('error', 'Failed to create agent profile');
    return NextResponse.redirect(url, { status: 302 });
  }

  // Create the agent_users link
  const { error: linkError } = await supabase
    .from('agent_users')
    .insert({
      id: userId,
      agent_id: agent.id,
      role: 'agent',
    });

  if (linkError) {
    const url = new URL('/dashboard/signup', request.url);
    url.searchParams.set('error', 'Failed to link agent account');
    return NextResponse.redirect(url, { status: 302 });
  }

  // Sign in the user
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    const url = new URL('/dashboard/login', request.url);
    url.searchParams.set('error', 'Account created. Please log in.');
    return NextResponse.redirect(url, { status: 302 });
  }

  const url = new URL('/dashboard/listings', request.url);
  return NextResponse.redirect(url, { status: 302 });
}
