export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { GymExplorer } from '@/components/gyms/gym-explorer';
import { GYM_COLS, GYM_CREDIT, gymSearchFilter, type Gym } from '@/lib/gym-utils';
import { geocodeUK, haversineMiles } from '@/lib/property-utils';

export const metadata: Metadata = {
  title: 'Gyms near you | Homeverb',
  description: 'Find gyms by name, town or postcode, on a map or as a list. See what is close to a home before you buy or rent.',
};

const LIMIT = 500;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function GymsPage({ searchParams }: { searchParams: { [k: string]: string | string[] | undefined } }) {
  const q = one(searchParams.q).replace(/[%,()*\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  const radius = Math.min(25, Number(one(searchParams.radius)) || 0);
  const sb = createPublicClient();
  const center = radius && q ? await geocodeUK(q) : null;

  let query = sb.from('gym_directory_public').select(GYM_COLS, { count: 'exact' });
  if (center) {
    const dLat = radius / 69;
    const dLng = radius / (69 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));
    query = query.gte('latitude', center.lat - dLat).lte('latitude', center.lat + dLat).gte('longitude', center.lng - dLng).lte('longitude', center.lng + dLng);
  } else {
    const f = gymSearchFilter(q);
    if (f) query = query.or(f);
  }
  const { data, count } = await query.order('name').range(0, LIMIT - 1);
  let gyms = (data || []) as unknown as Gym[];
  if (center) {
    gyms = gyms
      .filter((g) => g.latitude != null && g.longitude != null)
      .map((g) => ({ ...g, distance_miles: haversineMiles(center.lat, center.lng, Number(g.latitude), Number(g.longitude)) }))
      .filter((g) => (g.distance_miles as number) <= radius)
      .sort((a, b) => (a.distance_miles as number) - (b.distance_miles as number));
  }
  const total = center ? gyms.length : count ?? gyms.length;

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{q ? `Gyms ${center ? `within ${radius} miles of` : 'matching'} ${q}` : 'Find a gym'}</h1>
        <p className="mt-1 text-slate-600">{total} {total === 1 ? 'gym' : 'gyms'} listed. Handy to know before you choose where to live.</p>
        <form action="/gyms" className="mt-4 flex flex-wrap gap-2 text-sm">
          <input name="q" defaultValue={q} placeholder="Town, postcode or gym name" className="w-64 border border-slate-300 bg-white px-3 py-2" style={{ borderRadius: 3 }} />
          <select name="radius" defaultValue={String(radius || '')} className="border border-slate-300 bg-white px-3 py-2" style={{ borderRadius: 3 }}>
            <option value="">Any distance</option>
            <option value="1">Within 1 mile</option>
            <option value="3">Within 3 miles</option>
            <option value="5">Within 5 miles</option>
            <option value="10">Within 10 miles</option>
          </select>
          <button className="bg-[#124E50] px-4 py-2 font-semibold text-white" style={{ borderRadius: 3 }}>Search</button>
          {q && <Link href="/gyms" className="px-2 py-2 text-teal-700 hover:underline">Clear</Link>}
        </form>
        {radius > 0 && q && !center && <p className="mt-2 text-sm text-amber-700">We could not find &ldquo;{q}&rdquo; to measure from. Try a full postcode or a town.</p>}
        {gyms.length === 0 ? <p className="mt-6 text-slate-600">No gyms found. Try a wider area.</p> : <GymExplorer gyms={gyms} />}
        <p className="mt-8 text-xs leading-relaxed text-slate-500">{GYM_CREDIT} Map: &copy; OpenStreetMap contributors.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
