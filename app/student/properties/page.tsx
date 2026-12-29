export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { StudentSearchForm } from '@/components/student/student-search-form';
import { StudentCard } from '@/components/student/student-card';
import { STUDENT_COLS, STUDENT_MODES, type StudentRow, perPersonPw, milesBetween, withinToMiles, earliestStart, roomsBills, modeLabel } from '@/lib/student';

type SP = { [k: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const slug = one(searchParams.university);
  let name = '';
  if (slug) { const { data } = await createPublicClient().from('universities').select('name').eq('slug', slug).maybeSingle(); name = data?.name || ''; }
  const mode = one(searchParams.mode);
  const what = mode === 'rooms' ? 'Student rooms' : mode === 'pbsa' ? 'Student halls' : 'Student houses';
  return { title: `${what}${name ? ` near ${name}` : ''} | Homeverb`, description: `${what}${name ? ` near ${name}` : ''}, with rent per person per week.`, robots: { index: Boolean(name) && !one(searchParams.max_pw) } };
}

export default async function StudentSearchPage({ searchParams }: { searchParams: SP }) {
  const mode = STUDENT_MODES.some((m) => m.value === one(searchParams.mode)) ? one(searchParams.mode) : '';
  const slug = one(searchParams.university);
  const within = one(searchParams.within) || 'bike-25';
  const maxPw = Number(one(searchParams.max_pw)) || null;
  const start = /^\d{4}-\d{2}$/.test(one(searchParams.start)) ? one(searchParams.start) : '';
  const wantBills = one(searchParams.bills) === '1', wantEnsuite = one(searchParams.ensuite) === '1', noGuarantor = one(searchParams.no_guarantor) === '1', intl = one(searchParams.intl) === '1';
  const sort = one(searchParams.sort);

  const supabase = createPublicClient();
  const [{ data: unis }, uniRes] = await Promise.all([
    supabase.from('universities').select('slug, name').order('name'),
    slug ? supabase.from('universities').select('slug, name, latitude, longitude').eq('slug', slug).maybeSingle() : Promise.resolve({ data: null as any }),
  ]);
  const uni = uniRes.data as { slug: string; name: string; latitude: number; longitude: number } | null;
  const miles = uni ? withinToMiles(within) : null;

  let q = supabase.from('properties').select(STUDENT_COLS).eq('student_let', true).eq('market', 'residential').neq('status', 'withdrawn').eq('agents.status', 'approved');
  if (mode) q = q.eq('student_mode', mode);
  if (uni && miles) {
    const dLat = miles / 69, dLng = miles / (69 * Math.max(0.2, Math.cos((Number(uni.latitude) * Math.PI) / 180)));
    q = q.gte('latitude', Number(uni.latitude) - dLat).lte('latitude', Number(uni.latitude) + dLat).gte('longitude', Number(uni.longitude) - dLng).lte('longitude', Number(uni.longitude) + dLng);
  }
  if (noGuarantor) q = q.eq('guarantor_required', false);
  if (intl) q = q.eq('intl_students_ok', true);
  const { data } = await q.order('created_at', { ascending: false }).limit(300);

  let list = ((data || []) as unknown as StudentRow[]).map((p) => ({
    p, miles: uni && p.latitude != null && p.longitude != null ? milesBetween(Number(uni.latitude), Number(uni.longitude), Number(p.latitude), Number(p.longitude)) : null,
  }));
  if (uni && miles) list = list.filter((x) => x.miles != null && x.miles <= miles);
  if (maxPw) list = list.filter((x) => { const v = perPersonPw(x.p); return v != null && v <= maxPw; });
  if (wantBills) list = list.filter((x) => roomsBills(x.p) === true);
  if (wantEnsuite) list = list.filter((x) => (x.p.property_rooms || []).some((r) => r.ensuite || r.room_type === 'ensuite'));
  if (start) {
    const end = new Date(Number(start.slice(0, 4)), Number(start.slice(5, 7)), 0).toISOString().slice(0, 10);
    list = list.filter((x) => { const s = earliestStart(x.p); return !s || s <= end; });
  }
  list.sort((a, b) => {
    if (sort === 'price_asc') return (perPersonPw(a.p) ?? 1e9) - (perPersonPw(b.p) ?? 1e9);
    if (sort === 'price_desc') return (perPersonPw(b.p) ?? -1) - (perPersonPw(a.p) ?? -1);
    if (sort === 'newest' || !uni) return (b.p.created_at || '').localeCompare(a.p.created_at || '');
    return (a.miles ?? 1e9) - (b.miles ?? 1e9);
  });

  const values = { university: slug, within, max_pw: maxPw ? String(maxPw) : '', start, bills: wantBills ? '1' : '', ensuite: wantEnsuite ? '1' : '', no_guarantor: noGuarantor ? '1' : '', intl: intl ? '1' : '' };
  const tab = (m: string) => { const u = new URLSearchParams(); Object.entries(values).forEach(([k, v]) => v && u.set(k, v)); if (m) u.set('mode', m); return `/student/properties?${u.toString()}`; };
  const heading = `${mode ? modeLabel(mode) : 'Student accommodation'}${uni ? ` near ${uni.name}` : ''}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav wide />
      <div className="bg-[#10302f] text-white">
        <div className="mx-auto max-w-[1440px] px-4 pb-6 pt-5 sm:px-6 lg:px-8">
          <p className="text-sm text-white/70"><Link href="/student" className="hover:text-white">Student</Link> › Search</p>
          <div className="mt-3 inline-flex rounded-xl bg-white/10 p-1 text-sm font-semibold">
            <Link href={tab('')} className={`rounded-lg px-4 py-2 ${!mode ? 'bg-white text-teal-800' : 'text-white/90'}`}>All</Link>
            {STUDENT_MODES.map((m) => <Link key={m.value} href={tab(m.value)} className={`rounded-lg px-4 py-2 ${mode === m.value ? 'bg-white text-teal-800' : 'text-white/90'}`}>{m.label}</Link>)}
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{heading}</h1>
          {uni && <p className="mt-1 text-sm"><Link href={`/student/${uni.slug}`} className="font-semibold text-white underline">{uni.name} accommodation page</Link></p>}
          <p className="mt-1 text-sm text-white/75">{list.length} {list.length === 1 ? 'place' : 'places'} found{uni ? `, within ${(within.startsWith('walk') ? 'a ' : 'a ') + within.split('-')[1]} minute ${within.startsWith('walk') ? 'walk' : 'bike ride'} (estimated)` : ''}</p>
          <div className="mt-4"><StudentSearchForm unis={(unis || []) as any} mode={mode} values={values} /></div>
        </div>
      </div>
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {list.length > 1 && (
          <p className="mb-4 flex flex-wrap gap-4 text-sm text-slate-600">
            Sort:{[['', uni ? 'Nearest' : 'Newest'], ['price_asc', 'Cheapest'], ['price_desc', 'Most expensive'], ['newest', 'Newest']].map(([v, l]) => {
              const u = new URLSearchParams(); Object.entries({ ...values, mode }).forEach(([k, x]) => x && u.set(k, x)); if (v) u.set('sort', v);
              return <Link key={l} href={`/student/properties?${u.toString()}`} className={`font-semibold ${sort === v ? 'text-slate-900' : 'text-teal-700 hover:underline'}`}>{l}</Link>;
            })}
          </p>
        )}
        {list.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-semibold text-slate-900">Nothing matches yet</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">Try a longer journey time, a higher rent, or all types. New student listings are added by agents and student accommodation providers all the time.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link href="/student/properties" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Clear filters</Link>
              <Link href="/estate-agents" className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white">Find a letting agent</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map(({ p, miles: m }) => <StudentCard key={p.id} p={p} miles={m} uni={uni?.name} />)}</div>
        )}
        <p className="mt-8 text-xs text-slate-500">Times are estimates from the straight-line distance to the university&apos;s main campus (walking at 3 mph, cycling at 10 mph, routes 30% longer than a straight line). Check the real route before you sign.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
