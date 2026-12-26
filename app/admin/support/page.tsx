export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { SupportRequests, type SupportRequest } from '@/components/admin/support-requests';
import { ControlForm } from '@/components/admin/control-form';

export const metadata = { title: 'Support questions', robots: { index: false } };

export default async function AdminSupportPage() {
  const { supabase, user } = await requireAdmin();
  const [{ data }, { data: ctl }, { data: stat }] = await Promise.all([
    supabase.from('support_requests').select('id, created_at, name, email, message, context, audience, status, agent_id, reply, replied_at').order('created_at', { ascending: false }).limit(200),
    supabase.from('app_controls').select('key, value').in('key', ['support_ai_enabled', 'support_ai_daily_ceiling', 'alert_email']),
    supabase.rpc('support_controls'),
  ]);
  const c: Record<string, string> = Object.fromEntries(((ctl as any[]) || []).map((r) => [r.key, r.value]));
  const ids = Array.from(new Set(((data as any[]) || []).map((r) => r.agent_id).filter(Boolean)));
  const { data: ags } = ids.length ? await supabase.from('agents').select('id, name').in('id', ids) : { data: [] as any[] };
  const nameById = new Map(((ags as any[]) || []).map((a) => [a.id, a.name as string]));
  const rows: SupportRequest[] = ((data as any[]) || []).map((r) => ({ ...r, agent_name: r.agent_id ? nameById.get(r.agent_id) || null : null }));
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Support questions</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">Questions the assistant could not answer, sent by agents, brokers and software teams. Write a reply here (or draft one with AI and edit it). The reply shows on the agency&apos;s Your questions page and is emailed to them once email is set up.</p>
        <section className="mb-8 border border-slate-200 bg-white p-4">
          <h2 className="mb-1 text-base font-semibold text-slate-900">Assistant settings</h2>
          <p className="mb-4 text-xs text-slate-500">AI answers in the last 24 hours: {(stat as any)?.used ?? 0} of {(stat as any)?.ceiling ?? 1500}. At the ceiling, or when switched off, the assistant shows article links and the send-to-team form instead.</p>
          <ControlForm controls={[
            { key: 'support_ai_enabled', label: 'Assistant answers', kind: 'switch', value: c.support_ai_enabled || 'on' },
            { key: 'support_ai_daily_ceiling', label: 'Daily ceiling on AI answers', kind: 'number', value: c.support_ai_daily_ceiling || '1500', help: 'A safety cap on cost, across everyone.' },
            { key: 'alert_email', label: 'Email me when a question arrives', kind: 'text', value: c.alert_email || '', placeholder: 'you@example.com', help: 'Leave empty for no alert emails. Needs RESEND_API_KEY in Supabase, Edge Functions, Secrets.' },
          ]} />
        </section>
        <SupportRequests initial={rows} />
      </main>
    </div>
  );
}
