export const runtime = 'edge';
import { AgentNav } from '@/components/layout/agent-nav';
import { agentPage } from '@/lib/agent-page';
import { estimateDriveMinutes } from '@/lib/agent-calendar';

export const metadata = { title: 'Team workload', robots: { index: false } };

function weekStart(offset: number) {
  const d = new Date();
  const day = (d.getDay() + 6) % 7;
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day + offset * 7);
  return s;
}

export default async function LoadPage({ searchParams }: { searchParams: { w?: string } }) {
  const { supabase, user, agencyId } = await agentPage();
  const off = Math.max(-8, Math.min(8, parseInt(searchParams.w || '0', 10) || 0));
  const from = weekStart(off);
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7);
  const [{ data: team }, { data: vs }] = await Promise.all([
    supabase.from('agent_profiles').select('id, full_name').eq('agency_id', agencyId).order('full_name'),
    supabase.from('viewings').select('id, assigned_to, second_assigned_to, needs_two, starts_at, duration_minutes, property_id, status').eq('agency_id', agencyId).gte('starts_at', from.toISOString()).lt('starts_at', to.toISOString()).in('status', ['requested', 'booked', 'done']),
  ]);
  const ids = Array.from(new Set((vs || []).map((v: any) => v.property_id).filter(Boolean)));
  const { data: ps } = ids.length ? await supabase.from('properties').select('id, latitude, longitude').in('id', ids) : { data: [] as any[] };
  const pos = new Map((ps || []).map((p: any) => [p.id, p.latitude != null && p.longitude != null ? { lat: p.latitude, lng: p.longitude } : null]));

  const people = [...(team || []).map((t: any) => ({ id: t.id as string | null, name: t.full_name as string })), { id: null as string | null, name: 'Not assigned' }];
  const rows = people.map((p) => {
    const mine = (vs || []).filter((v: any) => v.assigned_to === p.id || (v.needs_two && v.second_assigned_to === p.id && p.id)).sort((a: any, b: any) => a.starts_at.localeCompare(b.starts_at));
    let drive = 0;
    for (let i = 0; i + 1 < mine.length; i++) {
      const a: any = mine[i], b: any = mine[i + 1];
      if (a.starts_at.slice(0, 10) !== b.starts_at.slice(0, 10)) continue;
      const pa: any = pos.get(a.property_id), pb: any = pos.get(b.property_id);
      if (pa && pb) drive += estimateDriveMinutes(pa, pb);
    }
    return { ...p, viewings: mine.length, hours: mine.reduce((n: number, v: any) => n + (v.duration_minutes || 20), 0) / 60, drive: drive / 60 };
  }).filter((r) => r.id !== null || r.viewings > 0);
  const max = Math.max(1, ...rows.map((r) => r.viewings));
  const label = `${from.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} to ${new Date(to.getTime() - 86400000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Team workload</h1>
        <p className="mb-4 text-sm text-slate-500">Viewings per person for the week. To move one, open it in the calendar and change who it is with.</p>
        <nav className="mb-4 flex items-center gap-3 text-sm font-semibold" aria-label="Week">
          <a className="text-[#124E50] underline underline-offset-2" href={`/dashboard/load?w=${off - 1}`}>Previous week</a>
          <span className="text-slate-800">{label}</span>
          <a className="text-[#124E50] underline underline-offset-2" href={`/dashboard/load?w=${off + 1}`}>Next week</a>
          {off !== 0 && <a className="text-slate-600 underline underline-offset-2" href="/dashboard/load">This week</a>}
        </nav>
        {rows.length === 0 ? <p className="rounded-[3px] border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">No team members yet. Add them on the Team page.</p> : (
          <ul className="divide-y divide-slate-200 rounded-[3px] border border-slate-200 bg-white">
            {rows.map((r) => (
              <li key={r.id || 'none'} className="px-3 py-3 text-sm">
                <div className="flex items-baseline justify-between"><b className="text-slate-900">{r.name}</b><span className="tabular-nums text-slate-700">{r.viewings} viewing{r.viewings === 1 ? '' : 's'} · {r.hours.toFixed(1)} h at viewings · about {r.drive.toFixed(1)} h driving</span></div>
                <div className="mt-2 h-2 rounded-sm bg-slate-100" role="img" aria-label={`${r.viewings} of ${max}`}><div className="h-2 rounded-sm bg-[#124E50]" style={{ width: `${(r.viewings / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-slate-500">Driving time is a straight-line estimate between back-to-back viewings on the same day, not a routed journey. Valuations are not counted because they are not assigned to a person yet. Only your agency sees this page.</p>
      </main>
    </div>
  );
}
