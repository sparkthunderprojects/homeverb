export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { SupportRequests, type SupportRequest } from '@/components/admin/support-requests';

export const metadata = { title: 'Support questions', robots: { index: false } };

export default async function AdminSupportPage() {
  const { supabase, user } = await requireAdmin();
  const { data } = await supabase.from('support_requests').select('id, created_at, name, email, message, context, audience, status, agent_id').order('created_at', { ascending: false }).limit(200);
  const ids = Array.from(new Set(((data as any[]) || []).map((r) => r.agent_id).filter(Boolean)));
  const { data: ags } = ids.length ? await supabase.from('agents').select('id, name').in('id', ids) : { data: [] as any[] };
  const nameById = new Map(((ags as any[]) || []).map((a) => [a.id, a.name as string]));
  const rows: SupportRequest[] = ((data as any[]) || []).map((r) => ({ ...r, agent_name: r.agent_id ? nameById.get(r.agent_id) || null : null }));
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Support questions</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">Questions the support assistant could not answer, sent by agents, brokers and software teams. Reply by email.</p>
        <SupportRequests initial={rows} />
      </main>
    </div>
  );
}
