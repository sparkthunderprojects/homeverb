import { searchReed, salaryText } from '@/lib/reed';

/** A short list of current jobs near a home or search area, from Reed. Hidden when the key is missing or Reed does not answer. */
export async function NearbyJobs({ town, postcode, compact }: { town?: string | null; postcode?: string | null; compact?: boolean }) {
  const place = (town || '').trim() || (postcode || '').trim().split(' ')[0];
  if (!place) return null;
  const res = await searchReed({ location: place, distance: 10, take: compact ? 5 : 6 });
  if (!res || !res.jobs.length) return null;
  const all = `https://www.reed.co.uk/jobs/jobs-in-${encodeURIComponent(place.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))}`;
  return (
    <section className={compact ? 'rounded-xl border border-slate-200 bg-white p-4' : 'mt-8 rounded-xl border border-slate-200 bg-white p-5'} aria-label="Jobs nearby">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {compact ? <h3 className="font-semibold text-slate-900">Jobs near {place}</h3> : <h2 className="text-lg font-bold text-slate-900">Jobs near {place}</h2>}
        <a href={all} target="_blank" rel="noopener noreferrer nofollow" className="text-xs font-semibold text-teal-800 hover:underline">
          See all {res.total.toLocaleString('en-GB')} on Reed
        </a>
      </div>
      <ul className="mt-3 divide-y divide-slate-100">
        {res.jobs.map((j) => {
          const pay = salaryText(j);
          return (
            <li key={j.id} className="py-2 first:pt-0 last:pb-0">
              <a href={j.url} target="_blank" rel="noopener noreferrer nofollow" className="text-sm font-semibold text-slate-900 hover:underline">
                {j.title}
              </a>
              <p className="text-xs text-slate-600">
                {j.employer}
                {j.location ? ` · ${j.location}` : ''}
                {pay ? ` · ${pay}` : ''}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-slate-500">Job listings from Reed. Applications are on reed.co.uk. Within about 10 miles.</p>
    </section>
  );
}
