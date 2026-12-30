export const runtime = 'edge';
import { AgentNav } from '@/components/layout/agent-nav';
import { agentPage } from '@/lib/agent-page';
import { REFERRAL_STAGES, fmtDate } from '@/lib/broker-ws';

export const metadata = { title: 'Broker referrals', robots: { index: false } };

export default async function ReferralsPage() {
  const { supabase, user, agencyId } = await agentPage();
  // Stage only. The table holds no loan, income, deposit or lender detail.
  const { data } = await supabase.from('broker_referrals').select('id, broker_name, buyer_name, property_label, stage, created_at').eq('agency_id', agencyId).order('created_at', { ascending: false }).limit(300);
  const rows = (data as any[]) || [];
  const label = (s: string) => (s === 'declined' ? 'Declined' : s === 'closed' ? 'Closed' : REFERRAL_STAGES.find(([v]) => v === s)?.[1] || s);
  const tone = (s: string) => (s === 'completed' ? 'bg-emerald-100 text-emerald-900' : s === 'referred' ? 'bg-slate-100 text-slate-700' : s === 'declined' || s === 'closed' ? 'bg-slate-100 text-slate-500' : 'bg-teal-100 text-teal-900');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="hv-msg mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Broker referrals</h1>
        <p className="mb-5 text-sm text-slate-500">Buyers you have introduced to a mortgage broker. You see the stage only, never the buyer&apos;s finances. Refer a buyer from the Enquiries page.</p>
        {rows.length === 0 ? <p className="rounded-[3px] border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">No referrals yet. Open an enquiry and choose &ldquo;Refer to a broker&rdquo;.</p> : (
          <ul className="divide-y divide-slate-200 rounded-[3px] border border-slate-200 bg-white">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-3 py-3 text-sm">
                <div className="min-w-0 flex-1"><b className="text-slate-900">{r.buyer_name}{r.property_label ? ` · ${r.property_label}` : ''}</b><div className="text-xs text-slate-500">Sent to {r.broker_name} on {fmtDate(r.created_at)}</div></div>
                <span className={`rounded-[3px] px-1.5 py-0.5 text-[11px] font-semibold ${tone(r.stage)}`}>{r.stage === 'referred' ? 'Referred' : r.stage === 'completed' ? 'Completed' : r.stage === 'declined' || r.stage === 'closed' ? label(r.stage) : 'In progress'}</span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
