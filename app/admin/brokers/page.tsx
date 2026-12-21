export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/layout/admin-nav';
import { BrokerStatusButtons } from '@/components/broker/admin-actions';
import { fcaRegisterUrl } from '@/lib/broker-constants';

export default async function AdminBrokersPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: admin } = await supabase.from('platform_admins').select('id').eq('id', user.id).maybeSingle();
  if (!admin) redirect('/admin/login');
  const { data } = await supabase.from('brokers').select('id,name,slug,frn,firm_type,principal_firm,status,email,phone,city,created_at').order('created_at', { ascending: false });
  const rows: any[] = data || [];
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-slate-900">Mortgage brokers</h1>
        <p className="mt-1 text-sm text-slate-600">Before approving, open the FCA Register link and check the firm name, that its status is authorised, and that it has mortgage permissions.</p>
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Firm</th><th className="px-4 py-3">FRN</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-slate-500">No broker firms have registered yet.</td></tr>}
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3"><p className="font-medium text-slate-900">{b.name}</p><p className="text-xs text-slate-500">{b.firm_type === 'appointed_representative' ? `AR of ${b.principal_firm || '?'}` : 'Directly authorised'}{b.city ? ` · ${b.city}` : ''}</p></td>
                  <td className="px-4 py-3"><a href={fcaRegisterUrl(b.frn)} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">{b.frn}</a></td>
                  <td className="px-4 py-3 text-slate-600">{b.email || '—'}<br />{b.phone || ''}</td>
                  <td className="px-4 py-3 capitalize">{b.status}</td>
                  <td className="px-4 py-3"><BrokerStatusButtons id={b.id} status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
