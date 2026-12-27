type J = { issue: string; contractor: string | null; status: string; cost: number | null; note: string | null; due: string | null; done: string | null };
type C = { item: string; due: string; done: string | null };
const d = (s: string) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function VendorLettings({ data }: { data: { jobs: J[]; compliance: C[] } | null }) {
  if (!data || (!data.jobs.length && !data.compliance.length)) return null;
  return (
    <>
      {data.jobs.length > 0 && (
        <section className="mt-6 border-t border-slate-300 pt-4">
          <h2 className="text-lg font-semibold text-slate-900">Repairs and maintenance</h2>
          <ul className="mt-2">{data.jobs.map((j, i) => (
            <li key={i} className="border-t border-slate-200 py-2 text-sm">
              <p className="font-medium text-slate-900">{j.issue}</p>
              <p className="text-xs text-slate-500">{[j.done ? `Done ${d(j.done)}` : j.status.replace(/_/g, ' '), j.contractor, j.cost != null ? `£${Number(j.cost).toLocaleString('en-GB')}` : null, !j.done && j.due ? `Due ${d(j.due)}` : null].filter(Boolean).join(' · ')}</p>
              {j.note && <p className="mt-1 text-slate-700">{j.note}</p>}
            </li>))}
          </ul>
        </section>
      )}
      {data.compliance.length > 0 && (
        <section className="mt-6 border-t border-slate-300 pt-4">
          <h2 className="text-lg font-semibold text-slate-900">Safety certificates and checks</h2>
          <ul className="mt-2">{data.compliance.map((c, i) => (
            <li key={i} className="flex justify-between gap-3 border-t border-slate-200 py-2 text-sm"><span>{c.item}</span><span className="text-slate-600">{c.done ? `Done ${d(c.done)}` : `Due ${d(c.due)}`}</span></li>))}
          </ul>
        </section>
      )}
    </>
  );
}
