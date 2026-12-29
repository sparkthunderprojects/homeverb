export const runtime = 'edge';
import { NearbyJobs } from '@/components/property/nearby-jobs';
import { Suspense } from 'react';
import { RelocatingLink } from '@/components/property/relocating-link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { SearchExperience } from '@/components/property/search-experience';
import { SearchFooter } from '@/components/search/search-footer';
import { PublicFooter } from '@/components/layout/public-footer';
import { slugify } from '@/lib/slug';
import { footerLists } from '@/lib/places-index';
import type { PropertyCardData } from '@/components/property/property-card';
import { geocodeUK, haversineMiles, parsePoly, pointInPoly, polyBounds } from '@/lib/property-utils';
import { AGENCY_COLS } from '@/lib/agency-utils';
import { redirect } from 'next/navigation';
import { isPlainPlace, NL_KEYS, parseSearch } from '@/lib/nl-search';
import { journeyArea, journeyTimes, JOURNEY_WORDS, type JourneyMode } from '@/lib/journey';
import { modeFromParam, parseKeywords, TEXT_SWITCHES, TEXT_SWITCH_KEYS } from '@/lib/keyword-search';

const FACET_CAP = 2000;
type SP = { [key: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function PropertiesSearchPage({ searchParams }: { searchParams: SP }) {
  const rawLoc = one(searchParams.location);
  // a sentence in the location box (from a link or bookmark): read it, then show the normal filtered page
  if (rawLoc && rawLoc.trim().split(/\s+/).length >= 3) {
    const nl = parseSearch(rawLoc, one(searchParams.listing_type) === 'rent' ? 'rent' : 'sale');
    if (!isPlainPlace(rawLoc, nl)) {
      const u = new URLSearchParams();
      for (const k of NL_KEYS) if (nl.params[k]) u.set(k, String(nl.params[k]));
      if (!u.get('listing_type') && one(searchParams.listing_type)) u.set('listing_type', one(searchParams.listing_type));
      u.set('nl', rawLoc.trim().slice(0, 200));
      if (nl.notice) u.set('nln', '1');
      redirect(`/properties?${u.toString()}`);
    }
  }
  const supabase = createPublicClient();

  const SEL_COLS = `id, listing_type, status, price, display_price, title, description, address_line_1, town, postcode,
       bedrooms, bathrooms, floor_area_sqm, property_type, latitude, longitude, created_at, featured_until,
       price_qualifier, chain_free, new_home, previous_price, reduced_at, tenure, reception_rooms,
       virtual_tour_url, floorplan_url, video_url, features, lease_years, ground_rent_pa, service_charge_pa, open_house_start, open_house_end, epc_rating, council_tax_band,
       property_images (url, position),
       agents:agency_id!inner (name, phone, email, status, logo_url),
       branches (name)`;
  let q = supabase
    .from('properties')
    .select(SEL_COLS, { count: 'exact' })
    .neq('status', 'withdrawn')
    .eq('market', 'residential')
    .eq('agents.status', 'approved');

  const listingType = one(searchParams.listing_type);
  // A university picked from the student pages: search around its main campus
  const uniSlug = one(searchParams.university).replace(/[^a-z0-9-]/g, '');
  const uniRow = uniSlug ? (await supabase.from('universities').select('name, latitude, longitude').eq('slug', uniSlug).maybeSingle()).data : null;
  const location = uniRow ? uniRow.name : one(searchParams.location).replace(/[,()%*]/g, ' ').trim();
  const types = one(searchParams.property_type).split(',').filter(Boolean);
  const minPrice = Number(one(searchParams.min_price)) || null;
  const maxPrice = Number(one(searchParams.max_price)) || null;
  const minBeds = one(searchParams.bedrooms);
  const maxBeds = one(searchParams.max_bedrooms);
  const sort = one(searchParams.sort);
  const radius = uniRow ? Number(one(searchParams.radius)) || 2 : Number(one(searchParams.radius)) || 0;
  const keywords = parseKeywords(one(searchParams.keywords));
  const tenure = one(searchParams.tenure);
  // A position picked from the search suggestions beats guessing from the place name
  const pLat = Number(one(searchParams.lat));
  const pLng = Number(one(searchParams.lng));
  const pickedCentre = uniRow ? { lat: Number(uniRow.latitude), lng: Number(uniRow.longitude) } : one(searchParams.lat) && one(searchParams.lng) && pLat > 49 && pLat < 61 && pLng > -9 && pLng < 2.5 ? { lat: pLat, lng: pLng } : null;
  let polyL = parsePoly(one(searchParams.poly));
  // Journey-time search: the area reachable from a place in N minutes becomes the search area
  const jtRaw = one(searchParams.jt).replace(/[^A-Za-z0-9 ,.'-]/g, '').trim().slice(0, 60);
  const jtMode: JourneyMode = (['drive', 'cycle', 'walk'] as const).find((m) => m === one(searchParams.jtm)) || 'drive';
  const jtMins = Math.min(60, Math.max(5, Math.round(Number(one(searchParams.jtt)) || 30)));
  const jtPlace = /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*(\d[A-Za-z]{2})?$/.test(jtRaw) ? jtRaw.toUpperCase() : jtRaw;
  let journey: { label: string; place: string; status: 'on' | 'off' | 'place' | 'busy' } | null = null;
  let jCentre: { lat: number; lng: number } | null = null;
  if (jtRaw && !polyL) {
    const label = `${jtMins} minutes ${JOURNEY_WORDS[jtMode].by} of ${jtPlace}`;
    const r = await journeyArea(jtRaw, jtMode, jtMins);
    if ('polygon' in r) { polyL = r.polygon; jCentre = r.centre; journey = { label, place: jtPlace, status: 'on' }; }
    else journey = { label, place: jtPlace, status: 'off' in r ? 'off' : r.error };
  }
  const poly = polyL;
  const center = !poly && radius && location ? pickedCentre || (await geocodeUK(location)) : null;

  const applyBase = (qq: any) => {
    if (listingType === 'sale' || listingType === 'rent') qq = qq.eq('listing_type', listingType);
    if (poly) {
      const b = polyBounds(poly);
      qq = qq.gte('latitude', b.minLat).lte('latitude', b.maxLat).gte('longitude', b.minLng).lte('longitude', b.maxLng);
    } else if (center) {
      const dLat = radius / 69;
      const dLng = radius / (69 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));
      qq = qq.gte('latitude', center.lat - dLat).lte('latitude', center.lat + dLat).gte('longitude', center.lng - dLng).lte('longitude', center.lng + dLng);
    } else if (location) {
      const t = `%${location}%`;
      qq = qq.or(`town.ilike.${t},postcode.ilike.${t},title.ilike.${t},address_line_1.ilike.${t},county.ilike.${t},description.ilike.${t}`);
    }
    for (const k of keywords.include) qq = qq.or(`title.ilike.%${k}%,description.ilike.%${k}%`);
    // excluded words: keep homes with no description too (a missing value must not drop the home)
    for (const k of keywords.exclude) qq = qq.or(`title.is.null,title.not.ilike.%${k}%`).or(`description.is.null,description.not.ilike.%${k}%`);
    if (tenure === 'freehold' || tenure === 'leasehold') qq = qq.eq('tenure', tenure);
    if (one(searchParams.chain_free) === '1') qq = qq.eq('chain_free', true);
    // include / exclude / show only: 1 = only, 0 = exclude
    const newHome = modeFromParam(one(searchParams.new_home));
    if (newHome === 'only') qq = qq.eq('new_home', true);
    else if (newHome === 'exclude') qq = qq.or('new_home.is.null,new_home.eq.false');
    for (const key of TEXT_SWITCH_KEYS) {
      const mode = modeFromParam(one(searchParams[key]));
      const terms = TEXT_SWITCHES[key].terms;
      if (mode === 'only') qq = qq.or(terms.flatMap((t) => [`title.ilike.%${t}%`, `description.ilike.%${t}%`]).join(','));
      else if (mode === 'exclude') for (const t of terms) qq = qq.or(`title.is.null,title.not.ilike.%${t}%`).or(`description.is.null,description.not.ilike.%${t}%`);
    }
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
    .eq('market', 'residential')
    .eq('agents.status', 'approved');
  facetQ = applyBase(facetQ).limit(FACET_CAP);
  // Featured homes: the same search, kept apart from the results. A stable query (no clock in it) so the cache still works; expiry is checked below.
  let fq: any = supabase.from('properties').select(SEL_COLS).eq('status', 'available').eq('market', 'residential').eq('agents.status', 'approved').not('featured_until', 'is', null);
  fq = applyBase(fq);
  if (types.length) fq = fq.in('property_type', types);
  if (minPrice) fq = fq.gte('price', minPrice);
  if (maxPrice) fq = fq.lte('price', maxPrice);
  if (minBeds) fq = fq.gte('bedrooms', Number(minBeds));
  if (maxBeds) fq = fq.lte('bedrooms', Number(maxBeds));
  const [{ data, count }, facetRes, featRes] = await Promise.all([q.limit(200), facetQ, fq.limit(12)]);


  let rows: any[] = data || [];
  if (poly) {
    rows = rows.filter((p) => p.latitude != null && p.longitude != null && pointInPoly(Number(p.latitude), Number(p.longitude), poly));
  } else if (center) {
    rows = rows
      .filter((p) => p.latitude != null && p.longitude != null && haversineMiles(center.lat, center.lng, Number(p.latitude), Number(p.longitude)) <= radius);
  }
  let facetRows: any[] = facetRes?.data || [];
  const facetTruncated = facetRows.length >= FACET_CAP;
  if (poly) {
    facetRows = facetRows.filter((p) => p.latitude != null && p.longitude != null && pointInPoly(Number(p.latitude), Number(p.longitude), poly));
  } else if (center) {
    facetRows = facetRows.filter((p) => p.latitude != null && p.longitude != null && haversineMiles(center.lat, center.lng, Number(p.latitude), Number(p.longitude)) <= radius);
  }
  const facets = {
    // [price, bedrooms, property type] per listing; kept as small tuples to keep the page light
    rows: facetRows.map((r) => [Number(r.price) || 0, r.bedrooms == null ? -1 : Number(r.bedrooms), r.property_type || ''] as [number, number, string]),
    truncated: facetTruncated,
  };
  let journeyTimesMap: Record<string, number> = {};
  const properties: PropertyCardData[] = rows.map((p: any) => ({
    ...p,
    images: p.property_images || [],
    agency_name: p.agents?.name ?? null,
    agency_logo: p.agents?.logo_url ?? null,
    agency_phone: p.agents?.phone ?? null,
    agency_email: p.agents?.email ?? null,
    branch_name: p.branches?.name ?? null,
  }));
  if (jCentre) {
    const homes = [...rows, ...([])].filter((p: any) => p.latitude != null && p.longitude != null).map((p: any) => ({ id: p.id as string, lat: Number(p.latitude), lng: Number(p.longitude) }));
    const times = await journeyTimes(jCentre, jtMode, homes);
    const tag = (p: PropertyCardData) => (times[p.id] != null ? { ...p, journey: `${times[p.id]} min ${JOURNEY_WORDS[jtMode].verb} to ${jtPlace}` } : p);
    for (let i = 0; i < properties.length; i++) properties[i] = tag(properties[i]);
    journeyTimesMap = times;
  }
  const nowMs = Date.now();
  let featRows: any[] = (featRes?.data || []).filter((p: any) => p.featured_until && new Date(p.featured_until).getTime() > nowMs && p.agents?.status === 'approved');
  if (poly) featRows = featRows.filter((p) => p.latitude != null && p.longitude != null && pointInPoly(Number(p.latitude), Number(p.longitude), poly));
  else if (center) featRows = featRows.filter((p) => p.latitude != null && p.longitude != null && haversineMiles(center.lat, center.lng, Number(p.latitude), Number(p.longitude)) <= radius);
  // fair rotation when more than three match
  for (let i = featRows.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [featRows[i], featRows[j]] = [featRows[j], featRows[i]]; }
  const featured: PropertyCardData[] = featRows.slice(0, 3).map((p: any) => ({
    journey: journeyTimesMap[p.id] != null ? `${journeyTimesMap[p.id]} min ${JOURNEY_WORDS[jtMode].verb} to ${jtPlace}` : null,
    ...p,
    images: p.property_images || [],
    agency_name: p.agents?.name ?? null,
    agency_logo: p.agents?.logo_url ?? null,
    agency_phone: p.agents?.phone ?? null,
    agency_email: p.agents?.email ?? null,
    branch_name: p.branches?.name ?? null,
  }));

  const { data: townRows } = await supabase.from('properties').select('town').eq('market', 'residential').neq('status', 'withdrawn').not('town', 'is', null).limit(500);
  const nearbyAreas = Array.from(new Set((townRows || []).map((r: any) => r.town as string))).sort().slice(0, 24);

  // Estate agents in the area: nearest directory agencies to the middle of what was searched
  let agentsNearby: any[] = [];
  let agentsCentre: { lat: number; lng: number } | null = null;
  if (poly || location) {
    if (poly) {
      const b = polyBounds(poly);
      agentsCentre = { lat: (b.minLat + b.maxLat) / 2, lng: (b.minLng + b.maxLng) / 2 };
    } else if (center) {
      agentsCentre = center;
    } else {
      const withPos = rows.filter((p) => p.latitude != null && p.longitude != null);
      if (withPos.length) {
        agentsCentre = {
          lat: withPos.reduce((a, p) => a + Number(p.latitude), 0) / withPos.length,
          lng: withPos.reduce((a, p) => a + Number(p.longitude), 0) / withPos.length,
        };
      } else {
        agentsCentre = await geocodeUK(location);
      }
    }
    if (agentsCentre) {
      const dLat = 8 / 69;
      const dLng = 8 / (69 * Math.max(0.2, Math.cos((agentsCentre.lat * Math.PI) / 180)));
      const { data: ag } = await supabase
        .from('agency_directory_public')
        .select(AGENCY_COLS)
        .gte('latitude', agentsCentre.lat - dLat).lte('latitude', agentsCentre.lat + dLat)
        .gte('longitude', agentsCentre.lng - dLng).lte('longitude', agentsCentre.lng + dLng)
        .limit(80);
      const c = agentsCentre;
      agentsNearby = (ag || [])
        .map((a: any) => ({
          slug: a.slug as string,
          agentId: (a.agent_id as string | null) || null,
          name: a.name as string,
          street: a.street as string | null,
          city: a.city as string | null,
          postcode: a.postcode as string | null,
          claimed: Boolean(a.claimed),
          listing_count: Number(a.listing_count) || 0,
          miles: haversineMiles(c.lat, c.lng, Number(a.latitude), Number(a.longitude)),
          lat: Number(a.latitude),
          lng: Number(a.longitude),
          phone: (a.phone as string | null) || null,
          website: (a.website as string | null) || null,
        }))
        .sort((a: any, b: any) => (b.listing_count > 0 ? 1 : 0) - (a.listing_count > 0 ? 1 : 0) || a.miles - b.miles)
        .slice(0, 25);
      const logoIds = agentsNearby.map((a: any) => a.agentId).filter(Boolean).slice(0, 12);
      if (logoIds.length) {
        const { data: lg } = await supabase.from('agents').select('id, logo_url').in('id', logoIds);
        const byId = new Map((lg || []).map((x: any) => [x.id, x.logo_url as string | null]));
        agentsNearby = agentsNearby.map((a: any) => ({ ...a, logo: a.agentId ? byId.get(a.agentId) ?? null : null }));
      }
    }
  }

  // Links under the results: towns inside the results, towns close by, and the council-area house prices page
  let withinTowns: string[] = Array.from(new Set(rows.map((p: any) => String(p.town || '').trim()).filter((t) => t && t.toLowerCase() !== location.toLowerCase()))).slice(0, 8);
  let nearbyTowns: string[] = [];
  let housePricesSlug: string | null = null;
  let footCounty: string | undefined;
  let footTitles: { nearby?: string; within?: string } = {};
  if (!poly && location) {
    const c = agentsCentre;
    const listsP = footerLists(location);
    const [near, hp] = await Promise.all([
      c ? supabase.from('properties').select('town').eq('market', 'residential').neq('status', 'withdrawn').not('town', 'is', null)
        .gte('latitude', c.lat - 0.15).lte('latitude', c.lat + 0.15).gte('longitude', c.lng - 0.22).lte('longitude', c.lng + 0.22).limit(300) : Promise.resolve({ data: [] as any[] }),
      supabase.from('hpi_areas').select('slug').eq('slug', slugify(location)).maybeSingle(),
    ]);
    const skip = new Set([location.toLowerCase(), ...withinTowns.map((t) => t.toLowerCase())]);
    nearbyTowns = Array.from(new Set(((near as any).data || []).map((r: any) => String(r.town || '').trim()).filter((t: string) => t && !skip.has(t.toLowerCase())))).sort().slice(0, 8) as string[];
    housePricesSlug = (hp as any).data?.slug || null;
    const fl = await listsP;
    if (fl) { withinTowns = fl.within; nearbyTowns = fl.nearby; footCounty = fl.countyName; footTitles = { nearby: fl.nearbyTitle, within: fl.withinTitle }; }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav wide />
      <SearchExperience
        properties={properties}
        featured={featured}
        totalCount={poly || center ? properties.length : (count ?? properties.length)}
        heading={`${listingType === 'rent' ? 'Properties to rent' : listingType === 'sale' ? 'Properties for sale' : 'Properties'}${journey?.status === 'on' ? ` within ${journey.label}` : poly ? ' in your drawn area' : location ? ` in ${location}` : ''}`}
        nearbyAreas={nearbyAreas}
        listingType={listingType}
        facets={facets}
        polygon={poly}
        journey={journey}
        agents={agentsNearby}
        agentsLocation={poly ? '' : location}
        jobsPanel={!poly && location ? (one(searchParams.relocating) === '1'
          ? <Suspense fallback={null}><NearbyJobs town={location} compact /></Suspense>
          : <RelocatingLink place={location} href={`/properties?${new URLSearchParams([...Object.entries(searchParams).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string').map((x) => [k, x] as [string, string])), ['relocating', '1']]).toString()}`} />) : null}
        radiusApplied={Boolean(center)}
        radiusMissed={Boolean(radius && location && !center)}
      />
      {!poly && (
        <SearchFooter location={location} listingType={listingType} radius={radius} within={withinTowns} nearby={nearbyTowns} housePricesSlug={housePricesSlug} countyName={footCounty} nearbyTitle={footTitles.nearby} withinTitle={footTitles.within} />
      )}
      <PublicFooter />
    </div>
  );
}
