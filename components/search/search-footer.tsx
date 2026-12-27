import Link from 'next/link';
import { Building2, Landmark } from 'lucide-react';
import { RecentSearches } from '@/components/search/recent-searches';

type Props = {
  location: string;
  listingType: string; // 'sale' | 'rent' | ''
  radius: number;
  within: string[];
  nearby: string[];
  housePricesSlug: string | null;
  countyName?: string;
  nearbyTitle?: string;
  withinTitle?: string;
};

const HOUSES = 'detached,semi-detached,terraced';

export function SearchFooter({ location, listingType, radius, within, nearby, housePricesSlug, countyName, nearbyTitle, withinTitle }: Props) {
  const rent = listingType === 'rent';
  const verb = rent ? 'to rent' : 'for sale';
  const where = location ? ` in ${location}` : '';

  const url = (extra: Record<string, string> = {}, loc = location, keepRadius = true) => {
    const u = new URLSearchParams();
    if (listingType) u.set('listing_type', listingType);
    if (loc) u.set('location', loc);
    if (keepRadius && radius && loc === location) u.set('radius', String(radius));
    for (const [k, v] of Object.entries(extra)) u.set(k, v);
    return `/properties?${u.toString()}`;
  };

  const related = [
    { label: `Property ${verb}${where}`, href: url() },
    { label: `Houses ${verb}${where}`, href: url({ property_type: HOUSES }) },
    ...[2, 3, 4].map((n) => ({ label: `${n} bedroom houses ${verb}${where}`, href: url({ property_type: HOUSES, bedrooms: String(n), max_bedrooms: String(n) }) })),
    { label: `5+ bedroom houses ${verb}${where}`, href: url({ property_type: HOUSES, bedrooms: '5' }) },
  ];
  const flats = [
    { label: `Studio flats ${verb}${where}`, href: url({ property_type: 'flat', bedrooms: '0', max_bedrooms: '0' }) },
    { label: `1 bedroom flats ${verb}${where}`, href: url({ property_type: 'flat', bedrooms: '1', max_bedrooms: '1' }) },
    { label: `2 bedroom flats ${verb}${where}`, href: url({ property_type: 'flat', bedrooms: '2', max_bedrooms: '2' }) },
  ];

  const others = [
    { label: `Detached houses ${verb}${where}`, href: url({ property_type: 'detached' }) },
    { label: `Terraced houses ${verb}${where}`, href: url({ property_type: 'terraced' }) },
    { label: `Bungalows ${verb}${where}`, href: url({ property_type: 'bungalow' }) },
    ...(rent ? [] : [
      { label: `Property for auction${where}`, href: url({ keywords: 'auction' }) },
      { label: `Shared ownership properties${where}`, href: url({ keywords: 'shared ownership' }) },
    ]),
    { label: `Retirement properties ${verb}${where}`, href: url({ keywords: 'retirement' }) },
    { label: `Commercial properties ${verb}${where}`, href: `/commercial${rent ? '?listing_type=rent' : ''}` },
    { label: `New homes ${verb}${where}`, href: url({ new_home: '1' }) },
  ];

  const here = {
    title: location ? `${location}, ${rent ? 'to rent' : 'for sale'}` : `All homes ${verb}`,
    sub: `Properties ${rent ? 'To Rent' : 'For Sale'}${location ? ` in ${location}` : ''}`,
    href: url(),
  };

  const link = 'text-sm font-semibold text-teal-800 underline underline-offset-2 hover:text-teal-950';
  const chip = (list: string[]) => (
    <p className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
      {list.map((t) => <Link key={t} href={url({}, t, false)} className={link}>{t}</Link>)}
    </p>
  );

  return (
    <section aria-label="More searches" className="mx-auto max-w-[1400px] px-4 pb-12 pt-4 sm:px-6">
      <div className="border-t border-slate-200 pt-8">
        <div className="grid gap-10 lg:grid-cols-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Suggested links</h3>
            <ul className="mt-3 space-y-3 text-sm font-semibold text-teal-800">
              <li><Link href={housePricesSlug ? `/house-prices/${housePricesSlug}` : '/house-prices'} className="inline-flex items-center gap-2 hover:underline"><Landmark className="h-4 w-4" />View house prices{where}</Link></li>
              <li><Link href={location ? `/estate-agents?q=${encodeURIComponent(location)}` : '/estate-agents'} className="inline-flex items-center gap-2 hover:underline"><Building2 className="h-4 w-4" />Estate agents{where}</Link></li>
            </ul>
            {countyName && countyName.toLowerCase() !== location.toLowerCase() && (
              <p className="mt-4 text-sm text-slate-600">In <Link href={url({}, countyName, false)} className={link}>{countyName}</Link></p>
            )}
            {nearby.length > 0 && (
              <div className="mt-6 border-t border-slate-200 pt-5">
                <h4 className="text-sm font-bold text-slate-900">{nearbyTitle || `Nearby ${location}`}</h4>
                {chip(nearby)}
              </div>
            )}
            {within.length > 0 && (
              <div className="mt-5 border-t border-slate-200 pt-5">
                <h4 className="text-sm font-bold text-slate-900">{withinTitle || `Within ${location}`}</h4>
                {chip(within)}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">Exploring related searches</h3>
            <ul className="mt-3 space-y-2">
              {related.map((r) => <li key={r.label}><Link href={r.href} className={link}>{r.label}</Link></li>)}
            </ul>
            <ul className="mt-5 space-y-2 border-t border-slate-200 pt-5">
              {flats.map((r) => <li key={r.label}><Link href={r.href} className={link}>{r.label}</Link></li>)}
            </ul>
          </div>

          <RecentSearches current={here} />
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6">
          <h3 className="text-base font-bold text-slate-900">What other people are looking for</h3>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {others.map((o) => (
              <li key={o.label}>
                <Link href={o.href} className="flex h-full items-center justify-center rounded-[3px] border border-slate-200 bg-white p-3 text-center text-sm text-slate-800 hover:border-teal-500">{o.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
