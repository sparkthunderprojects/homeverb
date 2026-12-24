import { searchReed, summarise } from '@/lib/reed';
import { JobsList } from '@/components/property/jobs-list';

/** Jobs near a home or search area, from Reed, with a short snapshot of the local market. Hidden when the key is missing or Reed does not answer. */
export async function NearbyJobs({ town, postcode, compact }: { town?: string | null; postcode?: string | null; compact?: boolean }) {
  const place = (town || '').trim() || (postcode || '').trim().split(' ')[0];
  if (!place) return null;
  const res = await searchReed({ location: place, distance: 10, take: 100 });
  if (!res || !res.jobs.length) return null;
  const sum = summarise(res.jobs);
  const all = `https://www.reed.co.uk/jobs/jobs-in-${encodeURIComponent(place.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))}`;
  return (
    <section className={compact ? 'rounded-xl border border-slate-200 bg-white p-4' : 'mt-8 rounded-xl border border-slate-200 bg-white p-5'} aria-label="Jobs nearby">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {compact ? <h3 className="font-semibold text-slate-900">Jobs near {place}</h3> : <h2 className="text-lg font-bold text-slate-900">Jobs near {place}</h2>}
        <a href={all} target="_blank" rel="noopener noreferrer nofollow" className="text-xs font-semibold text-teal-800 hover:underline">
          Open on Reed
        </a>
      </div>
      <div className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
        <p><span className="font-semibold text-slate-900">{res.total.toLocaleString('en-GB')} jobs</span> within about 10 miles{sum.median ? <>. Typical advertised salary <span className="font-semibold text-slate-900">£{sum.median.toLocaleString('en-GB')}</span></> : null}.</p>
        {sum.employers.length > 0 && <p className="mt-1">Most adverts among the latest {sum.sample}: {sum.employers.map(([n, c]) => `${n} (${c})`).join(', ')}.</p>}
        {sum.median && <p className="mt-1 text-[11px] text-slate-500">Pay figure is the middle of the {sum.withPay} of the latest {sum.sample} jobs that show a yearly salary. Many adverts hide pay.</p>}
      </div>
      <JobsList place={place} initial={res.jobs} total={res.total} compact={compact} />
      <p className="mt-2 text-[11px] text-slate-500">Job listings from Reed. Applications are on reed.co.uk.</p>
    </section>
  );
}
