import Link from 'next/link';
import { AgencyLogo } from '@/components/agents/agency-logo';
import { type StudentRow, perPersonPw, modeTag, gbp, roomsBills, earliestStart, walkMins, bikeMins, hasFreeRoom } from '@/lib/student';

export function StudentCard({ p, miles, uni }: { p: StudentRow; miles?: number | null; uni?: string | null }) {
  const img = (p.property_images || []).slice().sort((a, b) => a.position - b.position)[0]?.url;
  const pw = perPersonPw(p);
  const bills = roomsBills(p);
  const rooms = p.property_rooms || [];
  const free = rooms.reduce((n, r) => n + r.units_available, 0);
  const total = rooms.reduce((n, r) => n + r.units, 0);
  const start = earliestStart(p);
  const multi = (p.student_mode === 'rooms' || p.student_mode === 'pbsa') && new Set(rooms.map((r) => r.rent_pw)).size > 1;
  const lines = [
    bills === true ? 'Bills included' : bills === false ? 'Bills not included' : '',
    miles != null && uni ? `${walkMins(miles)} min walk, ${bikeMins(miles)} min by bike (est.)` : '',
  ].filter(Boolean);
  const second = [
    p.student_mode === 'whole' ? (p.sharers || p.bedrooms ? `${p.sharers || p.bedrooms} sharers` : '') : total ? (free > 0 ? `${free} of ${total} rooms free` : 'No rooms free') : '',
    p.guarantor_required === false ? 'No guarantor needed' : '',
    p.intl_students_ok ? 'International students welcome' : '',
  ].filter(Boolean);
  return (
    <Link href={`/properties/${p.id}`} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-teal-500">
      <div className="relative h-44 bg-slate-100">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : <span className="flex h-full items-center justify-center text-sm text-slate-400">Photos coming soon</span>}
        <span className="absolute left-3 top-3 rounded-[3px] bg-[#124E50] px-2 py-1 text-xs font-bold text-white">{modeTag(p.student_mode)}</span>
        {p.student_mode !== 'whole' && !hasFreeRoom(p) && rooms.length > 0 && <span className="absolute right-3 top-3 rounded-[3px] bg-slate-800 px-2 py-1 text-xs font-bold text-white">Full</span>}
      </div>
      <div className="p-4">
        {pw != null ? <p className="text-2xl font-extrabold text-slate-900">{multi ? 'from ' : ''}{gbp(pw)} <span className="text-sm font-semibold text-slate-600">{p.student_mode === 'whole' ? 'pp pw' : 'pw'}</span></p> : <p className="text-lg font-bold text-slate-900">Ask the agent</p>}
        <p className="mt-1 font-semibold text-slate-900">{p.title || 'Student home'}</p>
        <p className="text-sm text-slate-600">{[p.town, p.postcode].filter(Boolean).join(', ')}</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          {lines.map((l) => <span key={l} className="block">{l}</span>)}
          {second.length > 0 && <span className="block">{second.join('. ')}</span>}
          {start && <span className="block">Available from {new Date(start).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>}
        </p>
        {p.agents?.name && (
          <div className="mt-3 flex items-center gap-2.5 border-t border-slate-100 pt-3">
            <AgencyLogo name={p.agents.name} logo={p.agents.logo_url} size={36} />
            <p className="min-w-0 truncate text-xs font-semibold text-slate-700">{p.agents.name}</p>
          </div>
        )}
      </div>
    </Link>
  );
}
