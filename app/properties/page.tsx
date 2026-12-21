export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { SearchExperience } from '@/components/property/search-experience';
import type { PropertyCardData } from '@/components/property/property-card';
import { geocodeUK, haversineMiles } from '@/lib/property-utils';
import { redirect } from 'next/navigation';
import { looksNatural, parseNatural } from '@/lib/nl-search';

type SP = { [key: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function PropertiesSearchPage({ searchParams }: { searchParams: SP }) {
  const rawLoc = one(searchParams.location);
  if (rawLoc && looksNatural(rawLoc)) {
    const nl = parseNatural(rawLoc);
    if (nl.understood) {
      const u = new URLSearchParams(nl.params);
      redirect(`/properties?${u.toString()}`);
    }
  }
  const supabase = await createSupabaseServerClient();

  let q = supabase
    .from('properties')
    .select(
      `id, listing_type, status, price, display_price, title, description, address_line_1, town, postcode,
       bedrooms, bathrooms, floor_area_sqm, property_type, latitude, longitude, created_at,
       price_qualifier, chain_free, new_home, previous_price, reduced_at, tenure, reception_rooms,
       virtual_tour_url, floorplan_url, video_url, features, lease_years, ground_rent_pa, service_charge_pa, open_house_start, open_house_end, epc_rating, council_tax_band,
       property_images (url, position),
       agents:agency_id!inner (name, phone, email, status),
       branches (name)`,
      { count: 'exact' },
    )
    .neq('status', 'withdrawn')
    .eq('agents.status', 'approved');

  const listingType = one(searchParams.listing_type);
  const location = one(searchParams.location).replace(/[,()%*]/g, ' ').trim();
  const types = one(searchParams.property_type).split(',').filter(Boolean);
  const minPrice = Number(one(searchParams.min_price)) || null;
  const maxPrice = Number(one(searchParams.max_price)) || null;
  const minBeds = one(searchParams.bedrooms);
  const maxBeds = one(searchParams.max_bedrooms);
  const sort = one(searchParams.sort);
  const radius = Number(one(searchParams.radius)) || 0;
  const keywords = one(searchParams.keywords).split(',').map((k) => k.replace(/[,()%*\\]/g, ' ').trim()).filter(Boolean).slice(0, 3);
  const tenure = one(searchParams.tenure);
  const center = radius && location ? await geocodeUK(location) : null;

  if (listingType === 'sale' || listingType === 'rent') q = q.eq('listing_type', listingType);
  if (center) {
    const dLat = radius / 69;
    const dLng = radius / (69 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));
    q = q.gte('latitude', center.lat - dLat).lte('latitude', center.lat + dLat).gte('longitude', center.lng - dLng).lte('longitude', center.lng + dLng);
  } else if (location) {
    const t = `%${location}%`;
    q = q.or(`town.ilike.${t},postcode.ilike.${t},title.ilike.${t},address_line_1.ilike.${t},county.ilike.${t},description.ilike.${t}`);
  }
  if (types.length) q = q.in('property_type', types);
  if (minPrice) q = q.gte('price', minPrice);
  if (maxPrice) q = q.lte('price', maxPrice);
  if (minBeds) q = q.gte('bedrooms', Number(minBeds));
  if (maxBeds) q = q.lte('bedrooms', Number(maxBeds));

  for (const k of keywords) q = q.or(`title.ilike.%${k}%,description.ilike.%${k}%`);
  if (tenure === 'freehold' || tenure === 'leasehold') q = q.eq('tenure', tenure);
  if (one(searchParams.chain_free) === '1') q = q.eq('chain_free', true);
  if (one(searchParams.new_home) === '1') q = q.eq('new_home', true);
  const minLease = Number(one(searchParams.min_lease)) || 0;
  if (minLease) q = q.gte('lease_years', minLease);
  if (one(searchParams.no_ground_rent) === '1') q = q.or('ground_rent_pa.eq.0,tenure.eq.freehold');
  if (one(searchParams.complete) === '1') q = q.not('floor_area_sqm', 'is', null).not('epc_rating', 'is', null).not('tenure', 'is', null).not('council_tax_band', 'is', null);
  if (one(searchParams.open_house) === '1') q = q.gte('open_house_end', new Date().toISOString());
  if (one(searchParams.reduced) === '1') q = q.not('previous_price', 'is', null);

  q = sort === 'price_asc' ? q.order('price', { ascending: true, nullsFirst: false })
    : sort === 'price_desc' ? q.order('price', { ascending: false, nullsFirst: false })
    : sort === 'oldest' ? q.order('created_at', { ascending: true })
    : sort === 'reduced' ? q.order('reduced_at', { ascending: false, nullsFirst: false })
    : q.order('created_at', { ascending: false });

  const { data, count } = await q.limit(200);

  let rows: any[] = data || [];
  if (center) {
    rows = rows
      .filter((p) => p.latitude != null && p.longitude != null && haversineMiles(center.lat, center.lng, Number(p.latitude), Number(p.longitude)) <= radius);
  }
  const properties: PropertyCardData[] = rows.map((p: any) => ({
    ...p,
    images: p.property_images || [],
    agency_name: p.agents?.name ?? null,
    agency_phone: p.agents?.phone ?? null,
    agency_email: p.agents?.email ?? null,
    branch_name: p.branches?.name ?? null,
  }));

  const { data: townRows } = await supabase.from('properties').select('town').neq('status', 'withdrawn').not('town', 'is', null).limit(500);
  const nearbyAreas = Array.from(new Set((townRows || []).map((r: any) => r.town as string))).sort().slice(0, 24);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <SearchExperience
        properties={properties}
        totalCount={count ?? properties.length}
        heading={`${listingType === 'rent' ? 'Properties to rent' : listingType === 'sale' ? 'Properties for sale' : 'Properties'}${location ? ` in ${location}` : ''}`}
        nearbyAreas={nearbyAreas}
        listingType={listingType}
        radiusApplied={Boolean(center)}
        radiusMissed={Boolean(radius && location && !center)}
      />
    </div>
  );
}
