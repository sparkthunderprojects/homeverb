export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { CommercialCard, COMMERCIAL_CARD_COLS, type CommercialCardData } from '@/components/commercial/commercial-card';
import { COMMERCIAL_USES, useLabel } from '@/lib/commercial';

type SP = { [key: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const rent = one(searchParams.listing_type) === 'rent';
  const use = one(searchParams.use);
  const what = use ? useLabel(use).toLowerCase() : 'commercial property';
  const title = `${what.charAt(0).toUpperCase() + what.slice(1)} ${rent ? 'to let' : 'for sale'} | Homeverb Commercial`;
  return { title, description: `Search ${what} ${rent ? 'to let' : 'for sale'} by use, size in sq ft and price per sq ft. Listed by agents on Homeverb.` };
}

const input = 'h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15';

export default async function CommercialSearchPage({ searchParams }: { searchParams: SP }) {
  const listingType = one(searchParams.listing_type) === 'rent' ? 'rent' : 'sale';
  const location = one(searchParams.location).replace(/[,()%*\\]/g, ' ').trim().slice(0, 80);
  const use = COMMERCIAL_USES.some((u) => u.value === one(searchParams.use)) ? one(searchParams.use) : '';
  const minSqft = Number(one(searchParams.min_sqft)) || null;
  const maxSqft = Number(one(searchParams.max_sqft)) || null;
  const maxPrice = Number(one(searchParams.max_price)) || null;
  const sort = one(searchParams.sort);

  const supabase = createPublicClient();
  let q = supabase
    .from('properties')
    .select(COMMERCIAL_CARD_COLS, { count: 'exact' })
    .eq('market', 'commercial')
    .eq('listing_type', listingType)
    .neq('status', 'withdrawn')
    .eq('agents.status', 'approved');
  if (use) q = q.eq('commercial_use', use);
  if (location) {
    const t = `%${location}%`;
    q = q.or(`town.ilike.${t},postcode.ilike.${t},title.ilike.${t},address_line_1.ilike.${t},county.ilike.${t}`);
  }
  if (minSqft) q = q.gte('floor_area_sqft', minSqft);
  if (maxSqft) q = q.lte('floor_area_sqft', maxSqft);
  if (maxPrice) q = q.lte('price', maxPrice);
  q = sort === 'price_asc' ? q.order('price', { ascending: true, nullsFirst: false })
    : sort === 'price_desc' ? q.order('price', { ascending: false, nullsFirst: false })
    : sort === 'size_desc' ? q.order('floor_area_sqft', { ascending: false, nullsFirst: false })
    : sort === 'size_asc' ? q.order('floor_area_sqft', { ascending: true, nullsFirst: false })
    : q.order('created_at', { ascending: false });
  const { data, count } = await q.limit(100);
  const rows = (data || []) as unknown as CommercialCardData[];

  const keep = new URLSearchParams();
  for (const k of ['location', 'use', 'min_sqft', 'max_sqft', 'max_price', 'sort']) if (one(searchParams[k])) keep.set(k, one(searchParams[k]));
  const tabHref = (t: 'sale' | 'rent') => `/commercial/properties?${new URLSearchParams({ ...Object.fromEntries(keep), listing_type: t }).toString()}`;
  const heading = `${use ? useLabel(use) : 'Commercial property'} ${listingType === 'rent' ? 'to let' : 'for sale'}${location ? ` in ${location}` : ''}`;
  const total = count ?? rows.length;
  const active = Boolean(use || location || minSqft || maxSqft || maxPrice);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav wide />
      <div className="bg-[#10302f] text-white">
        <div className="mx-auto max-w-[1440px] px-4 pb-6 pt-5 sm:px-6 lg:px-8">
          <p className="text-sm text-white/70"><Link href="/commercial" className="hover:text-white">Commercial</Link> › {listingType === 'rent' ? 'To let' : 'For sale'}</p>
          <div className="mt-3 inline-flex rounded-xl bg-white/10 p-1 text-sm font-semibold">
            <Link href={tabHref('sale')} className={`rounded-lg px-4 py-2 ${listingType === 'sale' ? 'bg-white text-teal-800' : 'text-white/90'}`}>For sale</Link>
            <Link href={tabHref('rent')} className={`rounded-lg px-4 py-2 ${listingType === 'rent' ? 'bg-white text-teal-800' : 'text-white/90'}`}>To let</Link>
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{heading}</h1>
          <p className="mt-1 text-sm text-white/75">{total} {total === 1 ? 'property' : 'properties'} found</p>
          <form action="/commercial/properties" className="mt-4 grid gap-2 rounded-xl bg-white p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1.3fr_1fr_1fr_1fr_auto]">
            <input type="hidden" name="listing_type" value={listingType} />
            <input name="location" defaultValue={location} placeholder="Town, postcode or area" aria-label="Location" className={input} />
            <select name="use" defaultValue={use} aria-label="Use" className={input}>
              <option value="">Any use</option>
              {COMMERCIAL_USES.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
            <input name="min_sqft" type="number" min={0} defaultValue={minSqft ?? ''} placeholder="Min sq ft" aria-label="Minimum size in square feet" className={input} />
            <input name="max_sqft" type="number" min={0} defaultValue={maxSqft ?? ''} placeholder="Max sq ft" aria-label="Maximum size in square feet" className={input} />
            <input name="max_price" type="number" min={0} defaultValue={maxPrice ?? ''} placeholder={listingType === 'rent' ? 'Max rent a year (£)' : 'Max price (£)'} aria-label={listingType === 'rent' ? 'Maximum rent per year' : 'Maximum price'} className={input} />
            <button className="h-11 rounded-lg bg-[#124E50] px-6 text-sm font-semibold text-white hover:opacity-90">Search</button>
            <select name="sort" defaultValue={sort} aria-label="Sort" className={`${input} sm:col-span-2 lg:col-span-1 lg:col-start-6 lg:row-start-2`}>
              <option value="">Most recent</option>
              <option value="price_asc">{listingType === 'rent' ? 'Rent: low to high' : 'Price: low to high'}</option>
              <option value="price_desc">{listingType === 'rent' ? 'Rent: high to low' : 'Price: high to low'}</option>
              <option value="size_desc">Largest first</option>
              <option value="size_asc">Smallest first</option>
            </select>
          </form>
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {active && (
          <p className="mb-4 text-sm text-slate-600">
            <Link href={`/commercial/properties?listing_type=${listingType}`} className="font-semibold text-teal-700 hover:underline">Clear filters</Link>
          </p>
        )}
        {rows.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No commercial properties match yet</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
              {active ? 'Try a wider size range, a different use or a bigger area.' : 'Commercial listings are being added by agents. Check back soon, or search for a commercial agent in your area.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {active && <Link href={`/commercial/properties?listing_type=${listingType}`} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Clear filters</Link>}
              <Link href="/commercial/agents" className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white">Find a commercial agent</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((p) => <CommercialCard key={p.id} p={p} />)}
          </div>
        )}
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <Link href="/commercial/agents" className="rounded-xl border border-slate-200 bg-white p-5 hover:border-teal-400">
            <h2 className="font-semibold text-slate-900">Find a commercial agent</h2>
            <p className="mt-1 text-sm text-slate-600">Search by use, service and area: sales, lettings, rent reviews, valuations and investment.</p>
          </Link>
          <Link href="/360/agents" className="rounded-xl border border-slate-200 bg-white p-5 hover:border-teal-400">
            <h2 className="font-semibold text-slate-900">Are you a commercial agent?</h2>
            <p className="mt-1 text-sm text-slate-600">List your properties and appear in the commercial agent search.</p>
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
