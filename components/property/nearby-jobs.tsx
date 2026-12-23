import Link from 'next/link';
import { searchReed, salaryText } from '@/lib/reed';

/** A short list of current jobs near a home, from Reed. Hidden when the key is missing or Reed does not answer. */
export async function NearbyJobs({ town, postcode }: { town?: string | null; postcode?: string | null }) {
  const place = (town || '').trim() || (postcode || '').trim().split(' ')[0];
  if (!place) return null;
  const res = await searchReed({ location: place, distance: 10, take: 6 });
  if (!res || !res.jobs.length) return null;
  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5" aria-label="Jobs nearby">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">Jobs near {place}</h2>
        <Link href={`/jobs?location=${encodeURIComponent(place)}`} className="text-sm font-semibold text-teal-800 hover:underline">
          Search all {res.total.toLocaleString('en-GB')} jobs
        </Link>
      </div>
      <ul className="mt-3 divide-y divide-slate-100">
        {res.jobs.map((j) => {
          const pay = salaryText(j);
          return (
            <li key={j.id} className="py-2.5">
              <a href={j.url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-slate-900 hover:underline">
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
      <p className="mt-3 text-[11px] text-slate-500">Job listings from Reed. Details and applications are on reed.co.uk. Within about 10 miles of {place}.</p>
    </section>
  );
}
