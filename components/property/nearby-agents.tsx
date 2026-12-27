import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { AgencyLogo } from '@/components/agents/agency-logo';

export type NearbyAgent = {
  slug: string;
  logo?: string | null;
  name: string;
  street: string | null;
  city: string | null;
  postcode: string | null;
  claimed: boolean;
  listing_count: number;
  miles: number;
  lat: number;
  lng: number;
  phone?: string | null;
  website?: string | null;
};

/** Estate agents close to what was searched. Links to the agent directory profile. */
export function NearbyAgents({ agents: all, location }: { agents: NearbyAgent[]; location: string }) {
  const agents = all.slice(0, 6);
  if (!agents.length) return null;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4" aria-label="Estate agents in this area">
      <h3 className="font-semibold text-slate-900">Estate agents in this area</h3>
      <ul className="mt-3 divide-y divide-slate-100">
        {agents.map((a) => (
          <li key={a.slug} className="py-2.5 first:pt-0 last:pb-0">
            <Link href={`/estate-agents/${a.slug}`} className="group block">
              <div className="flex items-start gap-3">
                <AgencyLogo name={a.name} logo={a.logo} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 group-hover:text-teal-800 group-hover:underline">{a.name}</span>
                    <span className="shrink-0 text-xs text-slate-500">{a.miles < 0.1 ? '<0.1' : a.miles.toFixed(1)} mi</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{[a.street, a.city].filter(Boolean).join(', ') || a.postcode}</span>
                  </div>
                  {a.listing_count > 0 && (
                    <span className="mt-1 inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800">
                      {a.listing_count} {a.listing_count === 1 ? 'property' : 'properties'} on Homeverb
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {location && (
        <Link href={`/estate-agents?q=${encodeURIComponent(location)}&radius=5`} className="mt-3 block text-sm font-medium text-teal-800 hover:underline">
          See all agents near {location}
        </Link>
      )}
    </section>
  );
}
