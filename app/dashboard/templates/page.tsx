export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { TemplatesManager } from '@/components/dashboard/templates-manager';

export const metadata = { title: 'Reply templates', robots: { index: false } };

export default async function TemplatesPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="hv-msg mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Reply templates</h1>
        <p className="mt-1 mb-6 max-w-2xl text-sm text-slate-600">Save the replies you send again and again. On an enquiry, choose a template and it opens in your email app with the buyer&apos;s name and the address filled in. You read it and send it yourself. Nothing is sent for you.</p>
        <TemplatesManager agencyId={au.agent_id} />
      </main>
    </div>
  );
}
