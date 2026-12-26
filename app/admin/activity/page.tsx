export const runtime = 'edge';
import Link from 'next/link';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';

type Col = { h: string; get: (r: any, n: Names) => string };
type Names = { agents: Record<string, string>; brokers: Record<string, string> };

const gbp = (n: any) => (n == null ? '' : '£' + Number(n).toLocaleString('en-GB'));
const when = (v: any) => (v ? new Date(v).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const cut = (s: any, n = 90) => { const t = String(s ?? ''); return t.length > n ? t.slice(0, n) + '…' : t; };

const TABS: Record<string, { label: string; table: string; cols: string; order: string; columns: Col[] }> = {
  enquiries: {
    label: 'Enquiries', table: 'enquiries', order: 'created_at',
    cols: 'id,created_at,name,email,phone,kind,status,message,agency_id',
    columns: [
      { h: 'When', get: (r) => when(r.created_at) }, { h: 'Name', get: (r) => r.name }, { h: 'Contact', get: (r) => [r.email, r.phone].filter(Boolean).join(' · ') },
      { h: 'Type', get: (r) => r.kind }, { h: 'Status', get: (r) => r.status }, { h: 'Agency', get: (r, n) => n.agents[r.agency_id] || '' }, { h: 'Message', get: (r) => cut(r.message) },
    ],
  },
  viewings: {
    label: 'Viewings', table: 'viewings', order: 'created_at',
    cols: 'id,created_at,visitor_name,visitor_phone,starts_at,status,agency_id',
    columns: [
      { h: 'Requested', get: (r) => when(r.created_at) }, { h: 'Name', get: (r) => r.visitor_name }, { h: 'Phone', get: (r) => r.visitor_phone },
      { h: 'Viewing time', get: (r) => when(r.starts_at) }, { h: 'Status', get: (r) => r.status }, { h: 'Agency', get: (r, n) => n.agents[r.agency_id] || '' },
    ],
  },
  offers: {
    label: 'Offers', table: 'offers', order: 'created_at',
    cols: 'id,created_at,name,email,phone,amount,status,buyer_position,mortgage_status,agency_id',
    columns: [
      { h: 'When', get: (r) => when(r.created_at) }, { h: 'Name', get: (r) => r.name }, { h: 'Contact', get: (r) => [r.email, r.phone].filter(Boolean).join(' · ') },
      { h: 'Amount', get: (r) => gbp(r.amount) }, { h: 'Status', get: (r) => r.status }, { h: 'Position', get: (r) => [r.buyer_position, r.mortgage_status].filter(Boolean).join(' / ') }, { h: 'Agency', get: (r, n) => n.agents[r.agency_id] || '' },
    ],
  },
  valuations: {
    label: 'Valuations', table: 'valuation_requests', order: 'created_at',
    cols: 'id,created_at,name,email,phone,address,postcode,status,agency_id',
    columns: [
      { h: 'When', get: (r) => when(r.created_at) }, { h: 'Name', get: (r) => r.name }, { h: 'Contact', get: (r) => [r.email, r.phone].filter(Boolean).join(' · ') },
      { h: 'Address', get: (r) => [r.address, r.postcode].filter(Boolean).join(', ') }, { h: 'Status', get: (r) => r.status }, { h: 'Agency', get: (r, n) => n.agents[r.agency_id] || '' },
    ],
  },
  alerts: {
    label: 'Alerts', table: 'saved_searches', order: 'created_at',
    cols: 'id,created_at,email,label,frequency,active,last_sent_at',
    columns: [
      { h: 'Created', get: (r) => when(r.created_at) }, { h: 'Email', get: (r) => r.email }, { h: 'Search', get: (r) => cut(r.label, 70) },
      { h: 'How often', get: (r) => r.frequency }, { h: 'On', get: (r) => (r.active ? 'Yes' : 'No') }, { h: 'Last sent', get: (r) => when(r.last_sent_at) },
    ],
  },
  mortgage: {
    label: 'Mortgage leads', table: 'mortgage_leads', order: 'created_at',
    cols: 'id,created_at,name,email,phone,purpose,property_price,deposit,stage,broker_id',
    columns: [
      { h: 'When', get: (r) => when(r.created_at) }, { h: 'Name', get: (r) => r.name }, { h: 'Contact', get: (r) => [r.email, r.phone].filter(Boolean).join(' · ') },
      { h: 'Purpose', get: (r) => r.purpose }, { h: 'Price / deposit', get: (r) => [gbp(r.property_price), gbp(r.deposit)].filter(Boolean).join(' / ') }, { h: 'Stage', get: (r) => r.stage }, { h: 'Broker', get: (r, n) => n.brokers[r.broker_id] || '' },
    ],
  },
  reviews: {
    label: 'Reviews', table: 'agency_reviews', order: 'created_at',
    cols: 'id,created_at,rating,kind,status,reviewer_name,body,agency_id',
    columns: [
      { h: 'When', get: (r) => when(r.created_at) }, { h: 'Rating', get: (r) => (r.rating != null ? `${r.rating}/5` : '') }, { h: 'Reviewer', get: (r) => r.reviewer_name },
      { h: 'Type', get: (r) => r.kind }, { h: 'Status', get: (r) => r.status }, { h: 'Agency', get: (r, n) => n.agents[r.agency_id] || '' }, { h: 'Review', get: (r) => cut(r.body, 110) },
    ],
  },
};

export default async function AdminActivityPage({ searchParams }: { searchParams: { tab?: string } }) {
  const { supabase, user } = await requireAdmin();
  const tab = searchParams.tab && TABS[searchParams.tab] ? searchParams.tab : 'enquiries';
  const cfg = TABS[tab];
  const since = new Date(Date.now() - 7 * 86400_000).toISOString();

  const keys = Object.keys(TABS);
  const [rowsRes, ...counts] = await Promise.all([
    supabase.from(cfg.table).select(cfg.cols).order(cfg.order, { ascending: false }).limit(100),
    ...keys.map((k) => supabase.from(TABS[k].table).select('id', { count: 'exact', head: true }).gte('created_at', since)),
  ]);
  const rows = (rowsRes.data || []) as any[];

  const agentIds = Array.from(new Set(rows.map((r) => r.agency_id).filter(Boolean)));
  const brokerIds = Array.from(new Set(rows.map((r) => r.broker_id).filter(Boolean)));
  const [ag, br] = await Promise.all([
    agentIds.length ? supabase.from('agents').select('id,name').in('id', agentIds) : Promise.resolve({ data: [] as any[] }),
    brokerIds.length ? supabase.from('brokers').select('id,name').in('id', brokerIds) : Promise.resolve({ data: [] as any[] }),
  ]);
  const names: Names = {
    agents: Object.fromEntries((ag.data || []).map((a: any) => [a.id, a.name])),
    brokers: Object.fromEntries((br.data || []).map((b: any) => [b.id, b.name])),
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <AdminNav userEmail={user.email || ''} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Activity</h1>
        <p className="mt-1 text-sm text-slate-600">Everything buyers, sellers and agents have sent through the site. Counts are the last 7 days; the table shows the latest 100.</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {keys.map((k, i) => (
            <Link key={k} href={`/admin/activity?tab=${k}`} className={`rounded-[3px] border px-4 py-2 text-sm font-medium ${k === tab ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'}`}>
              {TABS[k].label} <span className={`ml-1 rounded-[3px] px-1.5 text-xs ${k === tab ? 'bg-white/20' : 'bg-[#f4f6f8] text-slate-600'}`}>{counts[i]?.count ?? 0}</span>
            </Link>
          ))}
        </div>

        <div className="mt-5 overflow-hidden rounded-[3px] border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>{cfg.columns.map((c) => <th key={c.h} className="whitespace-nowrap px-4 py-3 font-medium">{c.h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-slate-50">
                    {cfg.columns.map((c) => <td key={c.h} className="px-4 py-3 text-slate-700">{c.get(r, names) || <span className="text-slate-300">—</span>}</td>)}
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={cfg.columns.length} className="px-4 py-10 text-center text-slate-500">Nothing here yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
