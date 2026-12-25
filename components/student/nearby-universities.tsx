import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { milesBetween, walkMins, bikeMins } from '@/lib/student';

/** Universities within about four miles of a home, with estimated walking and cycling times. */
export async function NearbyUniversities({ lat, lng }: { lat: number | null; lng: number | null }) {
  if (lat == null || lng == null) return null;
  const R = 4;
  const dLat = R / 69, dLng = R / (69 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const { data } = await createPublicClient().from('universities').select('slug, name, latitude, longitude')
    .gte('latitude', lat - dLat).lte('latitude', lat + dLat).gte('longitude', lng - dLng).lte('longitude', lng + dLng).limit(30);
  const rows = (data || []).map((u: any) => ({ ...u, miles: milesBetween(lat, lng, Number(u.latitude), Number(u.longitude)) })).filter((u: any) => u.miles <= R).sort((a: any, b: any) => a.miles - b.miles).slice(0, 4);
  if (!rows.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Universities nearby</h3>
      <ul className="space-y-2">
        {rows.map((u: any) => (
          <li key={u.slug} className="flex items-start justify-between gap-3 text-sm">
            <Link href={`/student/properties?university=${u.slug}`} className="font-medium text-teal-800 hover:underline">{u.name}</Link>
            <span className="shrink-0 text-xs text-slate-600">{u.miles.toFixed(1)} mi · {walkMins(u.miles)} min walk · {bikeMins(u.miles)} min by bike</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-slate-500">Estimated from the straight-line distance to the main campus. Not a routed journey.</p>
    </div>
  );
}
