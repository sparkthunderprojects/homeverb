export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { COMMERCIAL_SERVICES, COMMERCIAL_USES, serviceLabel, useLabel } from '@/lib/commercial';
import { geocodeUK, haversineMiles } from '@/lib/property-utils';
import { MapPin, Phone, Globe } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Commercial estate agents | Homeverb Commercial',
  description: 'Find commercial estate agents by property use, service and area: sales, lettings, rent reviews, lease renewals, valuations and investment.',
};

type SP = { [key: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';
const input = 'h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15';

export default async function CommercialAgentsPage({ searchParams }: { searchParams: SP }) {
  const location = one(searchParams.location).replace(/[,()%*\\]/g, ' ').trim().slice(0, 80);
  const use = COMMERCIAL_USES.some((u) => u.value === one(searchParams.use)) ? one(searchParams.use) : '';
  const service = COMMERCIAL_SERVICES.some((u) => u.value === one(searchParams.service)) ? one(searchParams.service) : '';
  const rics = one(searchParams.rics) === '1';

  const supabase = createPublicClient();
  let q = supabase
    .from('agents')
    .select('id, name, branch_name, phone, website, city, postcode, latitude, longitude, logo_url, tagline, directory_id, commercial_uses, commercial_services, commercial_rics')
    .eq('status', 'approved')
    .eq('commercial', true);
  if (use) q = q.contains('commercial_uses', [use]);
  if (service) q = q.contains('commercial_services', [service]);
  if (rics) q = q.eq('commercial_rics', true);
  const [{ data }, centre] = await Promise.all([q.limit(300), location ? geocodeUK(location) : Promise.resolve(null)]);

  const dirIds = (data || []).map((a: any) => a.directory_id).filter(Boolean);
  const { data: dirs } = dirIds.length ? await supabase.from('agency_directory_public').select('id, slug').in('id', dirIds) : { data: [] as any[] };
  const slugOf = new Map((dirs || []).map((d: any) => [d.id, d.slug as string]));

  let agents = (data || []).map((a: any) => ({
    ...a,
    slug: a.directory_id ? slugOf.get(a.directory_id) : null,
    miles: centre && a.latitude != null && a.longitude != null ? haversineMiles(centre.lat, centre.lng, Number(a.latitude), Number(a.longitude)) : null,
  }));
  // a place we could not find on the map falls back to matching the agent's town or postcode
  if (location && !centre) {
    const l = location.toLowerCase();
    agents = agents.filter((a: any) => `${a.city || ''} ${a.postcode || ''}`.toLowerCase().includes(l));
  }
  // nearest first when there is a place, otherwise A to Z. Never ranked by listings or activity.
  agents.sort((a: any, b: any) => (centre ? (a.miles ?? 9e9) - (b.miles ?? 9e9) : String(a.name).localeCompare(String(b.name))));
  agents = agents.slice(0, 60);
  const active = Boolean(location || use || service || rics);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav wide />
      <div className="bg-[#10302f] text-white">
        <div className="mx-auto max-w-[1440px] px-4 pb-6 pt-5 sm:px-6 lg:px-8">
          <p className="text-sm text-white/70"><Link href="/commercial" className="hover:text-white">Commercial</Link> › Agents</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Commercial estate agents</h1>
          <p className="mt-1 text-sm text-white/75">Agents who have told us they handle commercial property. Search by use, service and area.</p>
          <form action="/commercial/agents" className="mt-4 grid gap-2 rounded-xl bg-white p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1.2fr_1.4fr_auto]">
            <input name="location" defaultValue={location} placeholder="Town or postcode" aria-label="Location" className={input} />
            <select name="use" defaultValue={use} aria-label="Property use" className={input}>
              <option value="">Any use</option>
              {COMMERCIAL_USES.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
            <select name="service" defaultValue={service} aria-label="Service" className={input}>
              <option value="">Any service</option>
              {COMMERCIAL_SERVICES.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
            <button className="h-11 rounded-lg bg-[#124E50] px-6 text-sm font-semibold text-white hover:opacity-90">Search</button>
            <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2 lg:col-span-4"><input type="checkbox" name="rics" value="1" defaultChecked={rics} className="accent-teal-700" /> RICS member (stated by the agent)</label>
          </form>
        </div>
      </div>

      <main className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6">
        <p className="mb-4 text-sm text-slate-600">
          <b>{agents.length}</b> commercial {agents.length === 1 ? 'agent' : 'agents'}{centre ? ` nearest to ${location}` : ''}
          {active && <> · <Link href="/commercial/agents" className="font-semibold text-teal-700 hover:underline">Clear filters</Link></>}
        </p>
        {agents.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No commercial agents here yet</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">Agents choose to appear in this search from their Homeverb dashboard. {active ? 'Try a different use, service or area.' : 'Check back soon.'}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {active && <Link href="/commercial/agents" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Clear filters</Link>}
              <Link href="/estate-agents" className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white">Search all estate agents</Link>
            </div>
          </div>
        ) : (
          <ul className="space-y-3">
            {agents.map((a: any) => (
              <li key={a.id} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-lg font-bold text-slate-400">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {a.logo_url ? <img src={a.logo_url} alt="" className="h-full w-full object-contain" /> : String(a.name || '?').charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold text-slate-900">
                    {a.slug ? <Link href={`/estate-agents/${a.slug}`} className="hover:text-teal-700">{a.name}</Link> : a.name}
                    {a.commercial_rics && <span className="ml-2 align-middle rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">RICS member (stated by agent)</span>}
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-3.5 w-3.5" />{[a.city, a.postcode].filter(Boolean).join(', ') || 'UK'}{a.miles != null && <span className="ml-1 text-slate-400">· {a.miles < 10 ? a.miles.toFixed(1) : Math.round(a.miles)} miles</span>}</p>
                  {a.commercial_uses?.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{a.commercial_uses.map((u: string) => <span key={u} className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs text-slate-700">{useLabel(u)}</span>)}</div>}
                  {a.commercial_services?.length > 0 && <p className="mt-2 text-xs text-slate-500">{a.commercial_services.map(serviceLabel).join(' · ')}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
                  {a.phone && <a href={`tel:${a.phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#124E50] px-4 text-sm font-semibold text-white hover:opacity-90"><Phone className="h-4 w-4" /> {a.phone}</a>}
                  {a.website && <a href={/^https?:\/\//.test(a.website) ? a.website : `https://${a.website}`} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:border-teal-300"><Globe className="h-4 w-4" /> Website</a>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6 text-xs text-slate-500">Only agents who have chosen to list as commercial agents appear here. Homeverb does not rank agents.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
