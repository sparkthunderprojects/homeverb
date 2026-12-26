export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { AdminSms } from '@/components/dashboard/admin-sms';

export const metadata = { title: 'SMS credits', robots: { index: false } };
const gbp = (p: number) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function AdminSmsPage() {
  const { supabase, user } = await requireAdmin();
  const [{ data: stats }, { data: packs }, { data: set }, { data: ags }, { data: bal }] = await Promise.all([
    supabase.rpc('sms_stats'),
    supabase.from('sms_packs').select('id, name, credits, price_pence, active, sort').order('sort'),
    supabase.from('sms_settings').select('cost_pence_per_credit').eq('id', 1).maybeSingle(),
    supabase.from('agents').select('id, name').order('name').limit(500),
    supabase.from('agency_sms').select('balance').limit(2000),
  ]);
  const s: any = Array.isArray(stats) ? stats[0] : stats || {};
  const cost = Number(set?.cost_pence_per_credit ?? 5);
  const revenue = Number(s.revenue_pence || 0), sent = Number(s.credits_sent || 0), sold = Number(s.credits_sold || 0);
  const spend = Math.round(sent * cost);
  const outstanding = (bal || []).reduce((a: number, b: any) => a + (b.balance || 0), 0);
  const fig = (label: string, v: string, note?: string) => (<div className="border-l-2 border-slate-300 pl-3"><p className="text-xs text-slate-500">{label}</p><p className="text-2xl font-semibold tabular-nums text-slate-900">{v}</p>{note && <p className="text-xs text-slate-500">{note}</p>}</div>);
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">SMS credits</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">What agents have bought, what has been sent, and what you keep.</p>
        <div className="mb-8 grid grid-cols-2 gap-5 sm:grid-cols-4">
          {fig('Paid by agents', gbp(revenue), `${s.orders_paid || 0} orders`)}
          {fig('Texts sent', sent.toLocaleString('en-GB'), `${Number(s.credits_failed || 0)} failed and refunded`)}
          {fig('Estimated provider cost', gbp(spend), `at ${cost}p a text`)}
          {fig('Estimated margin', gbp(revenue - spend), 'before card fees and VAT')}
        </div>
        <p className="mb-8 text-sm text-slate-600">{sold.toLocaleString('en-GB')} credits sold. {outstanding.toLocaleString('en-GB')} credits are unspent in agents&apos; balances, so you still owe that many texts.</p>
        <AdminSms packs={(packs as any[]) || []} cost={cost} agencies={((ags as any[]) || []).map((a) => ({ id: a.id, name: a.name }))} />
      </main>
    </div>
  );
}
