export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { SearchExperience } from '@/components/property/search-experience';
import type { PropertyCardData } from '@/components/property/property-card';

type SP = { [key: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function PropertiesSearchPage({ searchParams }: { searchParams: SP }) {
  const supabase = await createSupabaseServerClient();

  let q = supabase
    .from('properties')
    .select(
      `id, listing_type, status, price, display_price, title, description, address_line_1, town, postcode,
       bedrooms, bathrooms, floor_area_sqm, property_type, latitude, longitude, created_at,
       property_images (url, position),
       agents:agency_id (name),
       branches (name)`,
      { count: 'exact' },
    )
    .neq('status', 'withdrawn');

  const listingType = one(searchParams.listing_type);
  const location = one(searchParams.location).replace(/[,()%*]/g, ' ').trim();
  const types = one(searchParams.property_type).split(',').filter(Boolean);
  const minPrice = Number(one(searchParams.min_price)) || null;
  const maxPrice = Number(one(searchParams.max_price)) || null;
  const minBeds = one(searchParams.bedrooms);
  const maxBeds = one(searchParams.max_bedrooms);
  const sort = one(searchParams.sort);

  if (listingType === 'sale' || listingType === 'rent') q = q.eq('listing_type', listingType);
  if (location) {
    const t = `%${location}%`;
    q = q.or(`town.ilike.${t},postcode.ilike.${t},title.ilike.${t},address_line_1.ilike.${t},county.ilike.${t},description.ilike.${t}`);
  }
  if (types.length) q = q.in('property_type', types);
  if (minPrice) q = q.gte('price', minPrice);
  if (maxPrice) q = q.lte('price', maxPrice);
  if (minBeds) q = q.gte('bedrooms', Number(minBeds));
  if (maxBeds) q = q.lte('bedrooms', Number(maxBeds));

  q = sort === 'price_asc' ? q.order('price', { ascending: true, nullsFirst: false })
    : sort === 'price_desc' ? q.order('price', { ascending: false, nullsFirst: false })
    : q.order('created_at', { ascending: false });

  const { data, count } = await q.limit(200);

  const properties: PropertyCardData[] = (data || []).map((p: any) => ({
    ...p,
    images: p.property_images || [],
    agency_name: p.agents?.name ?? null,
    branch_name: p.branches?.name ?? null,
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <h1 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">
          {listingType === 'rent' ? 'Properties to rent' : listingType === 'sale' ? 'Properties for sale' : 'Properties'}
          {location ? ` in ${location}` : ''}
        </h1>
        <SearchExperience properties={properties} totalCount={count ?? properties.length} />
      </main>
    </div>
  );
}
