export const runtime = 'edge';
import { AgentNav } from '@/components/layout/agent-nav';
import { agentPage } from '@/lib/agent-page';

export const metadata = { title: 'Your questions', robots: { index: false } };
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function QuestionsPage() {
  const { supabase, user } = await agentPage();
  const { data } = await supabase.rpc('my_support_requests');
  const rows = ((data as any[]) || []);
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="hv-msg mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Your questions</h1>
        <p className="mb-6 mt-1 max-w-2xl text-sm text-slate-500">Questions you sent to the Homeverb team from the Help panel, and the replies. Replies are also emailed to the address you used.</p>
        {rows.length === 0 ? <p className="text-sm text-slate-600">You have not sent any questions yet. Use the Help button at the bottom of any page.</p> : (
          <ul className="space-y-4">
            {rows.map((r) => (
              <li key={r.id} className="rounded-[3px] border border-slate-200 bg-white p-4 text-sm">
                <p className="text-xs text-slate-500">Sent {when(r.created_at)}</p>
                <p className="mt-1 whitespace-pre-wrap text-slate-900">{r.message}</p>
                {r.reply ? <div className="mt-3 border-t border-slate-100 pt-3"><p className="text-xs font-semibold text-[#124E50]">Reply from Homeverb, {r.replied_at ? when(r.replied_at) : ''}</p><p className="mt-1 whitespace-pre-wrap text-slate-800">{r.reply}</p></div> : <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">Waiting for a reply.</p>}
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
