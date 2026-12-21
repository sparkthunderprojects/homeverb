import { monthLabel } from '@/lib/hpi-utils';

const cap = (s: string) => s.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

async function j<T>(url: string, revalidate: number): Promise<T | null> {
  try {
    const r = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(3000) } as RequestInit);
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Street crime (police.uk) and current flood warnings (Environment Agency) near a point. Hidden if neither responds. */
export async function AreaChecks({ lat, lng, postcode }: { lat: number | null | undefined; lng: number | null | undefined; postcode?: string | null }) {
  if (lat == null || lng == null) return null;
  const [crimes, floods] = await Promise.all([
    j<{ category: string; month: string }[]>(`https://data.police.uk/api/crimes-street/all-crime?lat=${lat}&lng=${lng}`, 86400),
    j<{ items?: unknown[] }>(`https://environment.data.gov.uk/flood-monitoring/id/floods?lat=${lat}&long=${lng}&dist=5`, 3600),
  ]);
  const hasCrime = Array.isArray(crimes) && crimes.length > 0;
  if (!hasCrime && !floods) return null;
  const by = new Map<string, number>();
  if (hasCrime) for (const c of crimes!) by.set(c.category, (by.get(c.category) || 0) + 1);
  const top = Array.from(by.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const month = hasCrime ? crimes![0].month : null;
  const max = top[0]?.[1] || 1;

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">Area checks</h2>
      {hasCrime && (
        <div className="mt-3">
          <h3 className="text-sm font-semibold text-slate-900">Reported crime within about a mile{month ? `, ${monthLabel(month + '-01')}` : ''}</h3>
          <p className="text-sm text-slate-600">{crimes!.length.toLocaleString()} incidents reported to police.</p>
          <ul className="mt-2 space-y-1.5">
            {top.map(([k, v]) => (
              <li key={k} className="flex items-center gap-3 text-xs text-slate-600">
                <span className="w-44 shrink-0 truncate">{cap(k)}</span>
                <span className="h-2 flex-1 rounded bg-slate-100"><span className="block h-2 rounded bg-teal-600" style={{ width: `${(v / max) * 100}%` }} /></span>
                <span className="w-8 text-right font-medium text-slate-900">{v}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {floods && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-slate-900">Flood warnings</h3>
          <p className="text-sm text-slate-600">
            {(floods.items?.length ?? 0) === 0 ? 'No flood warnings or alerts are in force within 5km right now.' : `${floods.items!.length} flood warning${floods.items!.length === 1 ? '' : 's'} or alert${floods.items!.length === 1 ? '' : 's'} in force within 5km.`}{' '}
            This is today&apos;s status, not long-term risk.{' '}
            <a href={`https://check-long-term-flood-risk.service.gov.uk/postcode${postcode ? `?postcode=${encodeURIComponent(postcode)}` : ''}`} target="_blank" rel="noopener noreferrer" className="font-medium text-teal-700 hover:underline">Check long-term flood risk on GOV.UK</a>
          </p>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Crime data from data.police.uk (England, Wales and Northern Ireland) and flood data from the Environment Agency (England), under the Open Government Licence. Crime counts are not adjusted for population.</p>
    </section>
  );
}
