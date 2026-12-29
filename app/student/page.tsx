export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { AiBox } from '@/components/search/ai-box';
import { StudentSearchForm } from '@/components/student/student-search-form';
import { StudentCard } from '@/components/student/student-card';
import { STUDENT_COLS, STUDENT_MODES, type StudentRow } from '@/lib/student';

export const metadata: Metadata = {
  title: 'Student accommodation: houses, rooms and halls | Homeverb',
  description: 'Find student houses, individual rooms and purpose-built student halls near your university. Rent shown per person, per week.',
};

export default async function StudentHome({ searchParams }: { searchParams: { mode?: string; ai?: string } }) {
  const ai = searchParams.ai === '1';
  const mode = STUDENT_MODES.some((m) => m.value === searchParams.mode) ? (searchParams.mode as string) : 'whole';
  const supabase = createPublicClient();
  const [{ data: unis }, { data: latest }] = await Promise.all([
    supabase.from('universities').select('slug, name').order('name'),
    supabase.from('properties').select(STUDENT_COLS).eq('student_let', true).eq('market', 'residential').eq('status', 'available').eq('agents.status', 'approved').order('created_at', { ascending: false }).limit(6),
  ]);
  const rows = (latest || []) as unknown as StudentRow[];
  const chips: [string, string][] = [['Bills included', 'bills=1'], ['En-suite', 'ensuite=1'], ['No guarantor needed', 'no_guarantor=1'], ['International students welcome', 'intl=1']];
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <section
        aria-label="Search student accommodation"
        className="relative flex min-h-[560px] items-center justify-center bg-[#124E50] bg-cover bg-center px-4 py-14 text-center text-white sm:min-h-[640px]"
        style={{ backgroundImage: "url('/student-hero.webp')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d3a3c]/80 via-[#0d3a3c]/75 to-[#0d3a3c]/88" aria-hidden />
        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <div className="inline-flex rounded-xl bg-white/10 p-1 text-sm font-semibold backdrop-blur">
            {STUDENT_MODES.map((m) => (
              <Link key={m.value} href={`/student?mode=${m.value}`} className={`rounded-lg px-4 py-2 ${mode === m.value && !ai ? 'bg-white text-teal-800' : 'text-white/90'}`}>{m.label}</Link>
            ))}
            <Link href="/student?ai=1" className={`rounded-lg px-4 py-2 ${ai ? 'bg-white text-teal-800' : 'text-white/90'}`}>AI search</Link>
          </div>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-5xl md:text-6xl">Student homes, near your university</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white drop-shadow sm:text-xl">Search by university. Rent shown per person, per week.</p>
          <div className="mt-7">{ai ? <div className="mx-auto max-w-4xl"><AiBox kind="student" dark unis={((unis || []) as any[]).map((u) => ({ slug: u.slug, name: u.name }))} /></div> : <StudentSearchForm unis={(unis || []) as any} mode={mode} />}</div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {chips.map(([l, q]) => <Link key={l} href={`/student/properties?mode=${mode}&${q}`} className="rounded-[3px] bg-white/15 px-3.5 py-1.5 text-sm font-medium text-white backdrop-blur hover:bg-white/25">{l}</Link>)}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="mb-4 text-xl font-bold text-slate-900">Just added</h2>
        {rows.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map((p) => <StudentCard key={p.id} p={p} />)}</div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            Student listings are being added by agents and student accommodation providers now. <Link href="/estate-agents" className="font-semibold text-teal-700 hover:underline">Find a letting agent near your university</Link> to ask what is coming up.
          </div>
        )}
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Link href="/360/agents" className="rounded-xl border border-slate-200 bg-white p-6 hover:border-teal-500">
            <h2 className="font-semibold text-slate-900">Letting to students?</h2>
            <p className="mt-1 text-sm text-slate-600">List whole houses, individual rooms or student halls, and show rent per room per week.</p>
          </Link>
          <Link href="/dashboard/university" className="rounded-xl border border-slate-200 bg-white p-6 hover:border-teal-500">
            <h2 className="font-semibold text-slate-900">A university?</h2>
            <p className="mt-1 text-sm text-slate-600">List your halls and rooms, get student enquiries and have your own page.</p>
          </Link>
          <Link href="/properties?listing_type=rent" className="rounded-xl border border-slate-200 bg-white p-6 hover:border-teal-500">
            <h2 className="font-semibold text-slate-900">Not a student?</h2>
            <p className="mt-1 text-sm text-slate-600">Search every home to rent on Homeverb.</p>
          </Link>
        </div>
        <p className="mt-6 text-xs text-slate-500">Walking and cycling times are estimates from the straight-line distance to the university&apos;s main campus. They are not routed journeys.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
