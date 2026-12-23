export const runtime = 'edge';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { SearchExperience } from '@/components/property/search-experience';
import type { PropertyCardData } from '@/components/property/property-card';
import { geocodeUK, haversineMiles } from '@/lib/property-utils';
import { redirect } from 'next/navigation';
import { looksNatural, parseNatural } from '@/lib/nl-search';

const FACET_CAP = 2000;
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
  const supabase = createPublicClient();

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
  // A position picked from the search suggestions beats guessing from the place name
  const pLat = Number(one(searchParams.lat));
  const pLng = Number(one(searchParams.lng));
  const pickedCentre = one(searchParams.lat) && one(searchParams.lng) && pLat > 49 && pLat < 61 && pLng > -9 && pLng < 2.5 ? { lat: pLat, lng: pLng } : null;
  const center = radius && location ? pickedCentre || (await geocodeUK(location)) : null;

  const applyBase = (qq: any) => {
    if (listingType === 'sale' || listingType === 'rent') qq = qq.eq('listing_type', listingType);
    if (center) {
      const dLat = radius / 69;
      const dLng = radius / (69 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));
      qq = qq.gte('latitude', center.lat - dLat).lte('latitude', center.lat + dLat).gte('longitude', center.lng - dLng).lte('longitude', center.lng + dLng);
    } else if (location) {
      const t = `%${location}%`;
      qq = qq.or(`town.ilike.${t},postcode.ilike.${t},title.ilike.${t},address_line_1.ilike.${t},county.ilike.${t},description.ilike.${t}`);
    }
    for (const k of keywords) qq = qq.or(`title.ilike.%${k}%,description.ilike.%${k}%`);
    if (tenure === 'freehold' || tenure === 'leasehold') qq = qq.eq('tenure', tenure);
    if (one(searchParams.chain_free) === '1') qq = qq.eq('chain_free', true);
    if (one(searchParams.new_home) === '1') qq = qq.eq('new_home', true);
    const minLease = Number(one(searchParams.min_lease)) || 0;
    if (minLease) qq = qq.gte('lease_years', minLease);
    if (one(searchParams.no_ground_rent) === '1') qq = qq.or('ground_rent_pa.eq.0,tenure.eq.freehold');
    if (one(searchParams.complete) === '1') qq = qq.not('floor_area_sqm', 'is', null).not('epc_rating', 'is', null).not('tenure', 'is', null).not('council_tax_band', 'is', null);
    if (one(searchParams.open_house) === '1') qq = qq.gte('open_house_end', new Date().toISOString());
    if (one(searchParams.reduced) === '1') qq = qq.not('previous_price', 'is', null);
    return qq;
  };
  q = applyBase(q);
  if (types.length) q = q.in('property_type', types);
  if (minPrice) q = q.gte('price', minPrice);
  if (maxPrice) q = q.lte('price', maxPrice);
  if (minBeds) q = q.gte('bedrooms', Number(minBeds));
  if (maxBeds) q = q.lte('bedrooms', Number(maxBeds));

  q = sort === 'price_asc' ? q.order('price', { ascending: true, nullsFirst: false })
    : sort === 'price_desc' ? q.order('price', { ascending: false, nullsFirst: false })
    : sort === 'oldest' ? q.order('created_at', { ascending: true })
    : sort === 'reduced' ? q.order('reduced_at', { ascending: false, nullsFirst: false })
    : q.order('created_at', { ascending: false });

  // Light second query for the counts shown on the search bar: same search, but without the price / bedroom / type filters
  let facetQ: any = supabase
    .from('properties')
    .select('price, bedrooms, property_type, latitude, longitude, agents:agency_id!inner(status)')
    .neq('status', 'withdrawn')
    .eq('agents.status', 'approved');
  facetQ = applyBase(facetQ).limit(FACET_CAP);
  const [{ data, count }, facetRes] = await Promise.all([q.limit(200), facetQ]);

  let rows: any[] = data || [];
  if (center) {
    rows = rows
      .filter((p) => p.latitude != null && p.longitude != null && haversineMiles(center.lat, center.lng, Number(p.latitude), Number(p.longitude)) <= radius);
  }
  let facetRows: any[] = facetRes?.data || [];
  const facetTruncated = facetRows.length >= FACET_CAP;
  if (center) {
    facetRows = facetRows.filter((p) => p.latitude != null && p.longitude != null && haversineMiles(center.lat, center.lng, Number(p.latitude), Number(p.longitude)) <= radius);
  }
  const facets = {
    // [price, bedrooms, property type] per listing; kept as small tuples to keep the page light
    rows: facetRows.map((r) => [Number(r.price) || 0, r.bedrooms == null ? -1 : Number(r.bedrooms), r.property_type || ''] as [number, number, string]),
    truncated: facetTruncated,
  };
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
        facets={facets}
        radiusApplied={Boolean(center)}
        radiusMissed={Boolean(radius && location && !center)}
      />
    </div>
  );
}
