export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/layout/admin-nav';

const ROLE: Record<string, string> = { admin: 'bg-purple-100 text-purple-800', agent: 'bg-teal-100 text-teal-800', broker: 'bg-amber-100 text-amber-800', buyer: 'bg-[#f4f6f8] text-slate-700' };

export default async function AdminUsersPage({ searchParams }: { searchParams: { q?: string; role?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: adminUser } = await supabase.from('platform_admins').select('id').eq('id', user.id).maybeSingle();
  if (!adminUser) redirect('/admin/login');

  const { data } = await supabase.rpc('admin_list_users');
  const all: { id: string; email: string; created_at: string; last_sign_in_at: string | null; role: string }[] = (data as any[]) || [];
  const q = (searchParams.q || '').toLowerCase().trim();
  const role = searchParams.role || '';
  const rows = all.filter((u) => (!q || u.email.toLowerCase().includes(q)) && (!role || u.role === role));
  const count = (r: string) => all.filter((u) => u.role === r).length;
  const d = (s: string | null) => (s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-slate-900">Users</h1>
        <p className="mt-1 text-sm text-slate-600">{all.length} registered accounts</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(['buyer', 'agent', 'broker', 'admin'] as const).map((r) => (
            <a key={r} href={`/admin/users?role=${r}`} className="rounded-[3px] border border-slate-200 bg-white p-4 hover:border-teal-400"><p className="text-xs uppercase text-slate-500">{r}s</p><p className="text-2xl font-bold text-slate-900">{count(r)}</p></a>
          ))}
        </div>
        <form className="mt-5 flex gap-2" action="/admin/users">
          <input name="q" defaultValue={searchParams.q || ''} placeholder="Search by email" className="w-full max-w-sm rounded-[3px] border border-slate-300 px-3 py-2 text-sm" />
          {role && <input type="hidden" name="role" value={role} />}
          <button className="rounded-[3px] bg-[#124E50] px-4 py-2 text-sm font-semibold text-white">Search</button>
          {(q || role) && <a href="/admin/users" className="px-2 py-2 text-sm text-slate-600 underline">Clear</a>}
        </form>
        <div className="mt-4 overflow-x-auto rounded-[3px] border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3 text-left">Email</th><th className="px-4 py-3 text-left">Type</th><th className="px-4 py-3 text-left">Joined</th><th className="px-4 py-3 text-left">Last sign-in</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.slice(0, 500).map((u) => (<tr key={u.id}><td className="px-4 py-2.5 font-medium text-slate-900">{u.email}</td><td className="px-4 py-2.5"><span className={`rounded px-2 py-0.5 text-xs font-semibold capitalize ${ROLE[u.role] || ROLE.buyer}`}>{u.role}</span></td><td className="px-4 py-2.5 text-slate-600">{d(u.created_at)}</td><td className="px-4 py-2.5 text-slate-600">{d(u.last_sign_in_at)}</td></tr>))}
              {rows.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No users match.</td></tr>}
            </tbody>
          </table>
        </div>
        {rows.length > 500 && <p className="mt-2 text-xs text-slate-500">Showing the first 500 of {rows.length}.</p>}
      </main>
    </div>
  );
}
