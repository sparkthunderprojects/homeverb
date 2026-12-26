export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { ControlForm } from '@/components/admin/control-form';
import { OutreachPanel } from '@/components/admin/outreach-panel';

export const metadata = { title: 'Outreach', robots: { index: false } };
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default async function OutreachPage() {
  const { supabase, user } = await requireAdmin();
  const [{ data: ctl }, { data: tpl }, { data: aud }, { data: log }, { count: supp }] = await Promise.all([
    supabase.from('app_controls').select('key, value').in('key', ['outreach_enabled', 'outreach_from', 'outreach_reply_to', 'outreach_footer', 'outreach_daily_cap']),
    supabase.from('outreach_templates').select('id, subject, body, approved_at').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.rpc('outreach_audience', { p_limit: 1, p_count_only: true }),
    supabase.from('outreach_log').select('id, email, status, error, created_at').order('created_at', { ascending: false }).limit(40),
    supabase.from('outreach_suppressions').select('email', { count: 'exact', head: true }),
  ]);
  const c: Record<string, string> = Object.fromEntries(((ctl as any[]) || []).map((r) => [r.key, r.value]));
  const eligible = Number(((aud as any[]) || [])[0]?.total || 0);
  const need: string[] = [];
  if (c.outreach_enabled !== 'on') need.push('switch Outreach on below');
  if (!c.outreach_from) need.push('a from address');
  if (!c.outreach_footer) need.push('a footer with your company name and postal address');
  if (!(tpl as any)?.approved_at) need.push('approve the wording');
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Outreach to agencies</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">One plain email to branches that have not claimed their page. Nothing is sent until you switch it on, approve the wording and press send. Branches that opt out, and anyone you add to the opt-out list, are never written to again. {supp ?? 0} on the opt-out list.</p>
        <section className="mb-6 border border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Settings</h2>
          <ControlForm controls={[
            { key: 'outreach_enabled', label: 'Outreach sending', kind: 'switch', value: c.outreach_enabled || 'off', help: 'Off until you are ready. Test emails work while it is off.' },
            { key: 'outreach_from', label: 'From address', kind: 'text', value: c.outreach_from || '', placeholder: 'Homeverb <hello@homeverb.co.uk>', help: 'The domain must be verified in Resend. Using a separate subdomain for outreach protects your service emails if recipients complain.' },
            { key: 'outreach_reply_to', label: 'Replies go to (optional)', kind: 'text', value: c.outreach_reply_to || '', placeholder: 'you@example.com' },
            { key: 'outreach_footer', label: 'Footer: who you are and your postal address', kind: 'area', value: c.outreach_footer || '', placeholder: 'Homeverb, [company name], [postal address]', help: 'Required before any batch can send. The opt-out link is added for you.' },
            { key: 'outreach_daily_cap', label: 'Maximum emails in 24 hours', kind: 'number', value: c.outreach_daily_cap || '50', help: 'Start small and watch for complaints and bounces in Resend.' },
          ]} />
        </section>
        {tpl ? <OutreachPanel tpl={tpl as any} enabled={c.outreach_enabled === 'on'} ready={need.filter((n) => n !== 'switch Outreach on below')} eligible={eligible} /> : <p className="text-sm text-slate-600">No email template found.</p>}
        <section className="mt-6 border border-slate-200 bg-white p-4">
          <h2 className="mb-2 text-base font-semibold text-slate-900">Recent sends</h2>
          {((log as any[]) || []).length === 0 ? <p className="text-sm text-slate-500">Nothing sent yet.</p> : (
            <table className="w-full text-left text-xs"><tbody>{((log as any[]) || []).map((l) => <tr key={l.id} className="border-t border-slate-100"><td className="py-1.5 pr-3 text-slate-500">{when(l.created_at)}</td><td className="pr-3">{l.email}</td><td className="pr-3 font-semibold">{l.status}</td><td className="text-red-700">{l.error || ''}</td></tr>)}</tbody></table>
          )}
        </section>
      </main>
    </div>
  );
}
