export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { ControlForm } from '@/components/admin/control-form';
import { ConciergeRun } from '@/components/admin/concierge-run';

export const metadata = { title: 'Concierge', robots: { index: false } };
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const LABEL: Record<string, string> = { feed_quiet: 'No file for a while', feed_rejected: 'Upload rejected', first_file: 'First file report', onboard_3: 'Getting started (day 3)', onboard_10: 'Getting started (day 10)', brief: 'Your weekly summary' };

export default async function ConciergePage() {
  const { supabase, user } = await requireAdmin();
  const [{ data: ctl }, { data: log }, { data: ev }] = await Promise.all([
    supabase.from('app_controls').select('key, value').in('key', ['concierge_mode', 'concierge_stale_days', 'concierge_daily_cap', 'alert_email']),
    supabase.from('concierge_log').select('id, kind, sent_to, mode, status, created_at, agent_id').order('created_at', { ascending: false }).limit(40),
    supabase.rpc('admin_claim_evidence'),
  ]);
  const c: Record<string, string> = Object.fromEntries(((ctl as any[]) || []).map((r) => [r.key, r.value]));
  const claims = ((ev as any[]) || []);
  const yn = (b: boolean) => (b ? <span className="font-semibold text-emerald-700">Yes</span> : <span className="text-slate-500">No</span>);
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Concierge</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">Looks after agencies once a day with plain service emails (no AI): a property file that has gone quiet, a rejected upload, a report when the first file arrives, and a nudge if an approved agency has not connected a feed. You also get one summary each Monday. Emails go to the agency&apos;s account owner only, in plain templates, at most one per problem per week.</p>
        <section className="mb-6 border border-slate-200 bg-white p-4">
          <h2 className="mb-1 text-base font-semibold text-slate-900">Settings</h2>
          <p className="mb-4 text-xs text-slate-500">Start on Preview: every email goes to your alert address (set in Support), marked as a preview, so you can read what agencies would get. Switch to Live when you are happy. Needs RESEND_API_KEY in Supabase secrets.</p>
          <ControlForm controls={[
            { key: 'concierge_mode', label: 'Mode', kind: 'select', value: c.concierge_mode || 'off', options: [{ value: 'off', label: 'Off' }, { value: 'me', label: 'Preview (emails come to me)' }, { value: 'live', label: 'Live (agencies get them)' }], help: 'Runs every day at about 8:15 UK time (UTC).' },
            { key: 'concierge_stale_days', label: 'Days without a file before we write', kind: 'number', value: c.concierge_stale_days || '7' },
            { key: 'concierge_daily_cap', label: 'Most agency emails a day', kind: 'number', value: c.concierge_daily_cap || '40' },
          ]} />
          <div className="mt-5 border-t border-slate-100 pt-4"><ConciergeRun /></div>
          {!c.alert_email && <p className="mt-3 text-xs text-amber-700">No alert email is set yet. Add one in Admin, Support so previews and your weekly summary have somewhere to go.</p>}
        </section>
        <section className="mb-6 border border-slate-200 bg-white p-4">
          <h2 className="mb-1 text-base font-semibold text-slate-900">Claims waiting for you</h2>
          <p className="mb-3 text-xs text-slate-500">Checks done for you. A claim whose email is on the agency&apos;s own website domain is approved automatically. The rest wait for your click in Admin, Agencies. These checks are hints, not proof.</p>
          {claims.length === 0 ? <p className="text-sm text-slate-500">No claims are waiting.</p> : (
            <table className="w-full text-left text-xs"><thead className="text-slate-500"><tr><th className="py-1 pr-3">Agency</th><th className="pr-3">Claimant email</th><th className="pr-3">Email matches website</th><th className="pr-3">Matches listed email</th><th className="pr-3">Phone matches</th><th>Free email</th></tr></thead>
              <tbody>{claims.map((x) => <tr key={x.claim_id} className="border-t border-slate-100"><td className="py-1.5 pr-3 font-medium">{x.agency}</td><td className="pr-3">{x.claimant_email}</td><td className="pr-3">{yn(x.email_domain_matches_website)}</td><td className="pr-3">{yn(x.email_domain_matches_directory_email)}</td><td className="pr-3">{yn(x.phone_matches)}</td><td>{x.free_provider ? 'Yes' : 'No'}</td></tr>)}</tbody></table>
          )}
        </section>
        <section className="border border-slate-200 bg-white p-4">
          <h2 className="mb-2 text-base font-semibold text-slate-900">Recent emails</h2>
          {((log as any[]) || []).length === 0 ? <p className="text-sm text-slate-500">Nothing sent yet.</p> : (
            <table className="w-full text-left text-xs"><tbody>{((log as any[]) || []).map((l) => <tr key={l.id} className="border-t border-slate-100"><td className="py-1.5 pr-3 text-slate-500">{when(l.created_at)}</td><td className="pr-3">{LABEL[l.kind] || l.kind}</td><td className="pr-3">{l.sent_to}</td><td className="pr-3">{l.mode === 'live' ? 'Live' : 'Preview'}</td><td className={l.status === 'sent' ? 'font-semibold' : 'text-red-700'}>{l.status}</td></tr>)}</tbody></table>
          )}
        </section>
      </main>
    </div>
  );
}
