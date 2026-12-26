import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AdminSidebar, type AdminCounts } from '@/components/admin/admin-sidebar';

/** Admin shell: left sidebar, top bar, waiting counts. One database call per admin page. Every admin page renders this. */
export async function AdminNav({ userEmail }: { userEmail: string }) {
  let counts: AdminCounts | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.rpc('admin_attention');
    counts = (data as AdminCounts) || null;
  } catch { counts = null; }
  return <AdminSidebar email={userEmail} counts={counts} />;
}
