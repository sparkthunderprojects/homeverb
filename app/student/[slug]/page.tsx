export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { StudentCard } from '@/components/student/student-card';
import { STUDENT_COLS, type StudentRow, milesBetween } from '@/lib/student';

async function load(slug: string) {
  const sb = createPublicClient();
  const { data: uni } = await sb.from('universities').select('id, name, slug, city, website, latitude, longitude').eq('slug', slug).maybeSingle();
  if (!uni) return null;
  const { data: agent } = await sb.from('agents').select('id, name, email, phone, website, slug').eq('university_id', uni.id).eq('status', 'approved').maybeSingle();
  return { sb, uni, agent };
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const d = await load(params.slug);
  if (!d) return { title: 'Student accommodation | Homeverb' };
  return { title: `Student accommodation at ${d.uni.name} | Homeverb`, description: `Halls, rooms and student homes for ${d.uni.name}, with rent per person per week.` };
}

export default async function UniversityPage({ params }: { params: { slug: string } }) {
  const d = await load(params.slug);
  if (!d) notFound();
  const { sb, uni, agent } = d;
  const own = agent
    ? ((await sb.from('properties').select(STUDENT_COLS).eq('agency_id', agent.id).eq('student_let', true).neq('status', 'withdrawn').eq('agents.status', 'approved').order('created_at', { ascending: false }).limit(60)).data || []) as unknown as StudentRow[]
    : [];
  const dLat = 2 / 69, dLng = 2 / (69 * Math.max(0.2, Math.cos((Number(uni.latitude) * Math.PI) / 180)));
  const nearRaw = ((await sb.from('properties').select(STUDENT_COLS).eq('student_let', true).eq('market', 'residential').neq('status', 'withdrawn').eq('agents.status', 'approved')
    .gte('latitude', Number(uni.latitude) - dLat).lte('latitude', Number(uni.latitude) + dLat).gte('longitude', Number(uni.longitude) - dLng).lte('longitude', Number(uni.longitude) + dLng)
    .order('created_at', { ascending: false }).limit(60)).data || []) as unknown as StudentRow[];
  const ownIds = new Set(own.map((p) => p.id));
  const near = nearRaw.filter((p) => !ownIds.has(p.id)).map((p) => ({ p, miles: p.latitude != null && p.longitude != null ? milesBetween(Number(uni.latitude), Number(uni.longitude), Number(p.latitude), Number(p.longitude)) : null }))
    .filter((x) => x.miles != null && x.miles <= 2).sort((a, b) => (a.miles ?? 9) - (b.miles ?? 9)).slice(0, 12);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <div className="bg-[#10302f] text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
          <p className="text-sm text-white/70"><Link href="/student" className="hover:text-white">Student</Link> › {uni.name}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Student accommodation at {uni.name}</h1>
          <p className="mt-1 text-sm text-white/75">{uni.city}</p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link href={`/student/properties?university=${uni.slug}`} className="rounded-lg bg-white px-4 py-2 font-semibold text-teal-800">Search all student homes nearby</Link>
            {uni.website && <a href={uni.website} rel="noopener" className="rounded-lg border border-white/40 px-4 py-2 font-semibold text-white">University website</a>}
          </div>
        </div>
      </div>
      <main className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        {agent && (
          <section>
            <h2 className="text-xl font-bold text-slate-900">Run by {uni.name}</h2>
            <p className="mt-1 text-sm text-slate-600">The university’s own halls and rooms.{agent.phone ? ` Accommodation office: ${agent.phone}.` : ''}</p>
            {own.length === 0 ? (
              <p className="mt-4 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No university accommodation is listed here at the moment.</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{own.map((p) => <StudentCard key={p.id} p={p} miles={p.latitude != null && p.longitude != null ? milesBetween(Number(uni.latitude), Number(uni.longitude), Number(p.latitude), Number(p.longitude)) : null} uni={uni.name} />)}</div>
            )}
          </section>
        )}
        <section>
          <h2 className="text-xl font-bold text-slate-900">Other student homes within 2 miles</h2>
          <p className="mt-1 text-sm text-slate-600">From agents and student accommodation providers. Nearest first.</p>
          {near.length === 0 ? (
            <p className="mt-4 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Nothing listed nearby yet. <Link href={`/student/properties?university=${uni.slug}`} className="font-medium text-teal-700 hover:underline">Search a wider area.</Link></p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{near.map(({ p, miles }) => <StudentCard key={p.id} p={p} miles={miles} uni={uni.name} />)}</div>
          )}
        </section>
        {!agent && (
          <p className="text-sm text-slate-600">Are you at {uni.name}? <Link href="/dashboard/university" className="font-medium text-teal-700 hover:underline">List your university’s accommodation.</Link></p>
        )}
        <p className="text-xs text-slate-500">Times are estimates from the straight-line distance to the main campus. Check the real route before you sign.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
