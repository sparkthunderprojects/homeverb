import { createPublicClient } from '@/lib/supabase/public';
import { milesBetween, placesInBounds, type PlaceKind } from '@/lib/places';
import { GYM_CREDIT, safeUrl } from '@/lib/gym-utils';

export type DirItem = { name: string; sub: string; miles: number; lat: number; lng: number; href?: string | null };
export type DirCategory = { key: string; label: string; count: number; heading: string; all?: { label: string; href: string }; note: string; empty?: string; items: DirItem[] };

const RADIUS = 3;
const SHOWN = 6;
const WORSHIP: PlaceKind[] = ['mosques', 'churches', 'hindu', 'sikh', 'jewish', 'buddhist', 'otherfaiths'];
const WORSHIP_LABEL: Partial<Record<PlaceKind, string>> = { mosques: 'Mosque', churches: 'Church', hindu: 'Hindu temple', sikh: 'Sikh gurdwara', jewish: 'Synagogue', buddhist: 'Buddhist temple', otherfaiths: 'Jain or Baha\'i' };

async function nearKind(kind: PlaceKind, lat: number, lng: number) {
  const dLat = RADIUS / 69, dLng = RADIUS / (69 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const all = await placesInBounds(kind, { south: lat - dLat, north: lat + dLat, west: lng - dLng, east: lng + dLng });
  return all.map((p) => ({ p, miles: milesBetween(lat, lng, p.lat, p.lng) })).filter((x) => x.miles <= RADIUS).sort((a, b) => a.miles - b.miles);
}

/** What is around a place: the nearest few of each kind within about 3 miles, with true counts. */
export async function loadPlaceDirectory(lat: number, lng: number, name: string): Promise<DirCategory[]> {
  const sb = createPublicClient();
  const d = RADIUS / 69, dl = d / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const box = (q: any) => q.gte('latitude', lat - d).lte('latitude', lat + d).gte('longitude', lng - dl).lte('longitude', lng + dl);
  const q = encodeURIComponent(name);

  const [agentsRes, gymsRes, schools, gps, dentists, pharmacies, stations, ...worship] = await Promise.all([
    box(sb.from('agency_directory_public').select('slug, name, street, postcode, latitude, longitude').eq('category', 'Real estate agent')).limit(300),
    box(sb.from('gym_directory_public').select('slug, name, street, postcode, website, latitude, longitude')).limit(300),
    nearKind('schools', lat, lng), nearKind('gps', lat, lng), nearKind('dentists', lat, lng), nearKind('pharmacies', lat, lng), nearKind('stations', lat, lng),
    ...WORSHIP.map((k) => nearKind(k, lat, lng)),
  ]);

  const agents = ((agentsRes.data || []) as any[]).filter((a) => a.latitude != null).map((a) => ({ a, miles: milesBetween(lat, lng, Number(a.latitude), Number(a.longitude)) })).filter((x) => x.miles <= RADIUS).sort((x, y) => x.miles - y.miles);
  const gyms = ((gymsRes.data || []) as any[]).filter((g) => g.latitude != null).map((g) => ({ g, miles: milesBetween(lat, lng, Number(g.latitude), Number(g.longitude)) })).filter((x) => x.miles <= RADIUS).sort((x, y) => x.miles - y.miles);
  const worshipAll = worship.flatMap((rows, i) => rows.map((r) => ({ ...r, kind: WORSHIP[i] }))).sort((a, b) => a.miles - b.miles);

  const fromPlaces = (rows: { p: any; miles: number }[], sub: (p: any) => string) =>
    rows.slice(0, SHOWN).map(({ p, miles }) => ({ name: p.name, sub: sub(p), miles, lat: p.lat, lng: p.lng, href: p.href || null }));

  return [
    { key: 'agents', label: 'Estate agents', count: agents.length, heading: 'Estate agents in the Homeverb directory, nearest first', all: { label: `See all estate agents in ${name}`, href: `/estate-agents?q=${q}` }, note: 'Agents from the Homeverb directory. Homeverb does not rank or recommend agents.', items: agents.slice(0, SHOWN).map(({ a, miles }) => ({ name: a.name, sub: [a.street, a.postcode].filter(Boolean).join(', '), miles, lat: Number(a.latitude), lng: Number(a.longitude), href: `/estate-agents/${a.slug}` })) },
    { key: 'schools', label: 'Schools and colleges', count: schools.length, heading: 'Schools and colleges, nearest first', note: 'Schools from official open data. A school nearby is not a place there: check admissions with the school and council.', items: fromPlaces(schools, (p) => p.detail) },
    { key: 'gps', label: 'GP surgeries', count: gps.length, heading: 'GP surgeries, nearest first', note: 'GP surgeries from NHS open data.', items: fromPlaces(gps, (p) => p.detail) },
    { key: 'dentists', label: 'Dentists', count: dentists.length, heading: 'Dental practices, nearest first', note: 'Dental practices from NHS open data.', items: fromPlaces(dentists, (p) => p.detail) },
    { key: 'pharmacies', label: 'Pharmacies', count: pharmacies.length, heading: 'Pharmacies, nearest first', note: 'NHS community pharmacies from the NHS Consolidated Pharmaceutical List (Open Government Licence v3.0). Opening hours change: check with the pharmacy.', items: fromPlaces(pharmacies, (p) => p.detail) },
    { key: 'worship', label: 'Places of worship', count: worshipAll.length, heading: 'Places of worship, nearest first', note: 'From OpenStreetMap and faith directories, shown as listed. Homeverb does not assign denominations.', items: worshipAll.slice(0, SHOWN).map(({ p, miles, kind }) => ({ name: p.name, sub: [WORSHIP_LABEL[kind], p.detail].filter(Boolean).join(', '), miles, lat: p.lat, lng: p.lng })) },
    { key: 'stations', label: 'Stations', count: stations.length, heading: 'Stations, nearest first', note: 'Stations from official open data.', items: fromPlaces(stations, (p) => p.detail) },
    { key: 'gyms', label: 'Gyms', count: gyms.length, heading: 'Gyms, nearest first', all: { label: `See all gyms near ${name}`, href: `/gyms?q=${q}&radius=3` }, note: GYM_CREDIT, empty: `Gyms near ${name} are being added. England only, starting with the biggest towns and cities.`, items: gyms.slice(0, SHOWN).map(({ g, miles }) => ({ name: g.name, sub: [g.street, g.postcode].filter(Boolean).join(', '), miles, lat: Number(g.latitude), lng: Number(g.longitude), href: safeUrl(g.website) })) },
  ];
}
