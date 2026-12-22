import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** For admin pages: returns the signed-in platform admin, or sends the visitor to the admin sign-in. */
export async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: admin } = await supabase.from('platform_admins').select('id,name').eq('id', user.id).maybeSingle();
  if (!admin) redirect('/admin/login');
  return { supabase, user, admin };
}
