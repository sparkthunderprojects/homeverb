export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';

export const metadata = { title: 'Export your data', robots: { index: false } };

export default async function ExportPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const ag = au.agent_id;
  const n = async (t: string) => (await supabase.from(t).select('id', { count: 'exact', head: true }).eq('agency_id', ag)).count ?? 0;
  const [enq, app, con, vie, off] = await Promise.all([n('enquiries'), n('applicants'), n('agent_contacts'), n('viewings'), n('offers')]);
  const items: [string, string, number][] = [['enquiries', 'Enquiries', enq], ['applicants', 'Applicants', app], ['contacts', 'Contacts', con], ['viewings', 'Viewings', vie], ['offers', 'Offers', off]];
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Export your data</h1>
        <p className="mt-1 text-sm text-slate-600">Your data is yours. Download any of it as a spreadsheet (CSV) whenever you like. It opens in Excel, Numbers or Google Sheets.</p>
        <div className="mt-6 border border-slate-200 bg-white" style={{ borderRadius: 3 }}>
          {items.map(([k, label, c], i) => (
            <div key={k} className={`flex items-center justify-between px-5 py-4 ${i ? 'border-t border-slate-100' : ''}`}>
              <span className="text-slate-900">{label} <span className="text-sm text-slate-500">({c})</span></span>
              <a href={`/dashboard/export/${k}`} download className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50" style={{ borderRadius: 3 }}>Download CSV</a>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">Exports hold personal details about your buyers and contacts. Keep the files somewhere safe and treat them under your own data protection duties.</p>
      </main>
    </div>
  );
}
