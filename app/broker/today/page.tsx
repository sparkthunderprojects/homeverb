export const runtime = 'edge';
import Link from 'next/link';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { ListingBanner } from '@/components/broker/listing-banner';
import { TaskList } from '@/components/broker/task-list';
import { daysSince, daysUntil, fmtTime, gbp } from '@/lib/broker-ws';

export const metadata = { title: 'Today', robots: { index: false } };

const ukKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/London' });

export default async function BrokerToday() {
  const { supabase, user, firm } = await requireBroker();
  const now = new Date();
  const key = ukKey(now);
  const dayStart = new Date(`${key}T00:00:00Z`);
  const from = new Date(dayStart.getTime() - 3600000), to = new Date(dayStart.getTime() + 25 * 3600000);
  const in120 = new Date(now.getTime() + 120 * 86400000).toISOString().slice(0, 10);
  const [{ data: appts }, { data: cases }, { data: leads }, { data: refs }, { data: tasks }, { data: ends }] = await Promise.all([
    supabase.from('broker_appointments').select('id,title,kind,starts_at').eq('broker_id', firm.id).gte('starts_at', from.toISOString()).lt('starts_at', to.toISOString()).is('done_at', null).order('starts_at'),
    supabase.from('broker_cases').select('id,client_name,property_address,stage,waiting_on,waiting_since,loan_amount').eq('broker_id', firm.id).not('stage', 'in', '(completed,lost)').limit(500),
    supabase.from('mortgage_leads').select('id,name,purpose,created_at').eq('broker_id', firm.id).eq('stage', 'new').order('created_at').limit(20),
    supabase.from('broker_referrals').select('id,buyer_name,property_label,created_at').eq('broker_id', firm.id).eq('stage', 'referred').order('created_at').limit(20),
    supabase.from('broker_tasks').select('id,title,due_date').eq('broker_id', firm.id).is('done_at', null).not('due_date', 'is', null).lte('due_date', key).order('due_date').limit(50),
    supabase.from('broker_cases').select('id,client_name,product_end_date').eq('broker_id', firm.id).eq('stage', 'completed').not('product_end_date', 'is', null).lte('product_end_date', in120).order('product_end_date').limit(10),
  ]);
  const open = (cases as any[]) || [];
  const stuck = open.filter((c) => c.waiting_on !== 'none' && c.waiting_since).map((c) => ({ ...c, d: daysSince(c.waiting_since) })).filter((c) => c.d >= (c.waiting_on === 'client' ? 5 : 3)).sort((a, b) => b.d - a.d);
  const waitingClient = open.filter((c) => c.waiting_on === 'client').length;
  const waitingLender = open.filter((c) => c.waiting_on === 'lender').length;
  const hrs = (iso: string) => { const h = Math.round((now.getTime() - new Date(iso).getTime()) / 3600000); return h < 1 ? 'Under an hour' : h < 48 ? `${h} hours` : `${Math.round(h / 24)} days`; };
  const needReply = ((leads as any[]) || []).length + ((refs as any[]) || []).length;
  const heading = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
  const tile = (n: number, label: string) => <div className="rounded-xl border border-slate-200 bg-white p-3"><b className="block text-2xl text-slate-900">{n}</b><span className="text-xs text-slate-600">{label}</span></div>;
  const head = (t: string, href: string, label: string) => <div className="mb-1.5 flex items-baseline justify-between"><h2 className="text-sm font-semibold text-slate-800">{t}</h2>{label && <Link href={href} className="text-xs font-semibold text-[#124E50] underline underline-offset-2">{label}</Link>}</div>;
  const box = 'divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white';
  const empty = (t: string) => <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">{t}</p>;

  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <ListingBanner firm={firm} />
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Today</h1>
        <p className="mb-5 text-sm text-slate-500">{heading}</p>
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tile(((appts as any[]) || []).length, 'Appointments today')}{tile(waitingClient, 'Cases waiting on the client')}{tile(waitingLender, 'Cases waiting on a lender')}{tile(needReply, 'Leads and referrals not replied to')}
        </div>
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <section aria-label="Your diary">{head('Your diary', '/broker/appointments', 'Appointments')}
              {((appts as any[]) || []).length === 0 ? empty('Nothing booked today.') : <ul className={box}>{(appts as any[]).map((a) => <li key={a.id} className="flex gap-3 px-3 py-2.5 text-sm"><span className="w-14 shrink-0 font-semibold tabular-nums">{fmtTime(a.starts_at)}</span><span className="min-w-0 flex-1">{a.title}</span></li>)}</ul>}
            </section>
            <section aria-label="Cases that need a nudge">{head('Cases that need a nudge', '/broker/cases', 'Open cases')}
              {stuck.length === 0 ? empty('No case is stuck.') : <ul className={box}>{stuck.slice(0, 8).map((c) => <li key={c.id} className="flex items-center gap-3 px-3 py-2.5 text-sm"><span className="min-w-0 flex-1"><b className="text-slate-900">{c.client_name}</b>{c.property_address ? ` · ${c.property_address}` : ''}<span className="block text-xs text-slate-500">Waiting on the {c.waiting_on}{c.loan_amount ? ` · loan ${gbp(c.loan_amount)}` : ''}</span></span><span className="rounded-[3px] bg-red-100 px-1.5 py-0.5 text-[11px] font-semibold text-red-800">{c.d} days</span></li>)}</ul>}
            </section>
            <section aria-label="Tasks due">{head('Tasks due', '/broker/today', '')}<TaskList brokerId={firm.id} tasks={(tasks as any[]) || []} today={key} /></section>
          </div>
          <div className="space-y-6 lg:col-span-2">
            <section aria-label="New leads and referrals">{head('Waiting for a reply', '/broker/leads', 'Open leads')}
              {needReply === 0 ? empty('You have replied to everyone.') : <ul className={box}>
                {((refs as any[]) || []).map((r) => <li key={r.id} className="px-3 py-2.5 text-sm"><Link href="/broker/referrals" className="font-semibold text-slate-900 hover:underline">{r.buyer_name}</Link><span className="block text-xs text-slate-500">Agent referral{r.property_label ? ` · ${r.property_label}` : ''} · {hrs(r.created_at)}</span></li>)}
                {((leads as any[]) || []).map((l) => <li key={l.id} className="px-3 py-2.5 text-sm"><Link href="/broker/leads" className="font-semibold text-slate-900 hover:underline">{l.name}</Link><span className="block text-xs text-slate-500">Homeverb enquiry · {hrs(l.created_at)}</span></li>)}
              </ul>}
            </section>
            <section aria-label="Deal ends soon">{head('Deal ends soon', '/broker/renewals', 'All deal end dates')}
              {((ends as any[]) || []).length === 0 ? empty('No deals ending in the next 4 months.') : <ul className={box}>{(ends as any[]).map((c) => { const d = daysUntil(c.product_end_date); return <li key={c.id} className="flex items-center gap-3 px-3 py-2.5 text-sm"><span className="min-w-0 flex-1">{c.client_name}</span><span className={`rounded-[3px] px-1.5 py-0.5 text-[11px] font-semibold ${d <= 60 ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'}`}>{d < 0 ? 'Ended' : `${Math.ceil(d / 7)} weeks`}</span></li>; })}</ul>}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
