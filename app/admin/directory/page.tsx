export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';

export const metadata = { title: 'Directory additions', robots: { index: false } };

type Row = { id: string; source_id: string | null; name: string; street: string | null; city: string | null; postcode: string | null; phone: string | null; website: string | null; claimed: boolean; created_at: string };
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const key = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
const via = (s: string | null) => (s?.startsWith('web-') ? 'Found on the web (nightly)' : s?.startsWith('csv-') ? 'File import' : 'Other');

export default async function DirectoryAdditionsPage({ searchParams }: { searchParams?: { days?: string } }) {
  const { supabase, user } = await requireAdmin();
  const days = [14, 60, 365].includes(Number(searchParams?.days)) ? Number(searchParams?.days) : 14;
  const { data } = await supabase.rpc('admin_directory_added', { p_days: days });
  const rows = ((data as Row[]) || []);
  const groups = new Map<string, Row[]>();
  for (const r of rows) { const k = key(r.created_at); groups.set(k, [...(groups.get(k) || []), r]); }
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Directory additions</h1>
        <p className="mb-4 mt-1 text-sm text-slate-600">Agency branches added to the directory, newest first, grouped by the day they were added. New branches only show on the public site after you press Refresh site data on the Overview. Addresses and phone numbers are as found and are not checked.</p>
        <div className="mb-6 flex gap-2 text-sm">
          {[14, 60, 365].map((d) => <a key={d} href={`/admin/directory?days=${d}`} className={`border px-3 py-1 ${d === days ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>{d === 365 ? 'Last year' : `Last ${d} days`}</a>)}
        </div>
        {rows.length === 0 ? <p className="text-sm text-slate-500">Nothing added in this period.</p> : Array.from(groups.entries()).map(([k, list]) => (
          <section key={k} className="mb-6 border border-slate-200 bg-white p-4">
            <h2 className="mb-1 text-base font-semibold text-slate-900">{day(list[0].created_at)} <span className="font-normal text-slate-500">({list.length} added: {via(list[0].source_id)})</span></h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500"><tr><th className="py-1.5 pr-3">Branch</th><th className="pr-3">Address</th><th className="pr-3">Phone</th><th className="pr-3">Website</th><th>Claimed</th></tr></thead>
                <tbody>{list.map((r: Row) => (
                  <tr key={r.id} className="border-t border-slate-100 align-top">
                    <td className="py-1.5 pr-3 font-medium text-slate-900">{r.name}</td>
                    <td className="pr-3 text-slate-700">{[r.street, r.city, r.postcode].filter(Boolean).join(', ')}</td>
                    <td className="pr-3 text-slate-700">{r.phone || ''}</td>
                    <td className="pr-3">{r.website ? <a href={r.website} target="_blank" rel="noopener noreferrer nofollow" className="text-teal-800 underline">{r.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a> : ''}</td>
                    <td>{r.claimed ? 'Yes' : 'No'}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        ))}
        {rows.length >= 1000 && <p className="text-xs text-slate-500">Showing the newest 1,000.</p>}
      </main>
    </div>
  );
}
