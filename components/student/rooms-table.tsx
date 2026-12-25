import { type Room, roomTypeLabel, gbp, modeTag } from '@/lib/student';

type P = { student_mode: string | null; bills_included: boolean | null; guarantor_required: boolean | null; intl_students_ok: boolean | null; tenancy_months: number | null; sharers: number | null; available_from: string | null };
const d = (s: string) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const yn = (v: boolean | null, y: string, n: string) => (v === true ? y : v === false ? n : null);

export function StudentFacts({ p, rooms }: { p: P; rooms: Room[] }) {
  const facts = [
    yn(p.bills_included, 'Bills included', 'Bills not included'),
    yn(p.guarantor_required, 'Guarantor needed', 'No guarantor needed'),
    p.intl_students_ok ? 'International students welcome' : null,
    p.tenancy_months ? `${p.tenancy_months} month tenancy` : null,
    p.sharers ? `${p.sharers} sharers` : null,
  ].filter(Boolean) as string[];
  const mode = p.student_mode;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Student accommodation · {modeTag(mode)}</h3>
      {facts.length > 0 && <ul className="mb-4 grid gap-1.5 text-sm text-slate-700 sm:grid-cols-2">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
      {rooms.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500"><tr><th className="py-2 pr-3 font-medium">Room</th><th className="py-2 pr-3 font-medium">Rent</th><th className="py-2 pr-3 font-medium">Free</th><th className="py-2 pr-3 font-medium">Details</th><th className="py-2 font-medium">From</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rooms.slice().sort((a, b) => a.sort - b.sort || a.rent_pw - b.rent_pw).map((r) => {
                const bills = r.bills_included ?? p.bills_included;
                const bits = [roomTypeLabel(r.room_type), r.ensuite && r.room_type !== 'ensuite' ? 'en-suite' : '', r.size_sqm ? `${r.size_sqm} sqm` : '', bills === true ? 'bills incl.' : bills === false ? 'bills extra' : ''].filter(Boolean);
                return (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{r.label}</td>
                    <td className="py-2.5 pr-3 font-semibold">{gbp(r.rent_pw)} pw</td>
                    <td className="py-2.5 pr-3">{r.units_available > 0 ? `${r.units_available} of ${r.units}` : 'None'}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{bits.join(', ')}</td>
                    <td className="py-2.5 text-slate-600">{r.available_from ? d(r.available_from) : p.available_from ? d(p.available_from) : 'Ask'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Rent is per person, per week. Ask the agent how and when it is paid before you sign.</p>
    </div>
  );
}
