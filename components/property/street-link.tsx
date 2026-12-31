import Link from 'next/link';
import { getOutcode } from '@/lib/sold-store';
import { slugify } from '@/lib/sold-address';
import { titleCase } from '@/lib/sold-utils';

/** "More about <street>" link to the street page, shown only when the street is in the sold-prices data. */
export async function StreetLink({ address, postcode }: { address: string | null; postcode: string | null }) {
  if (!address || !postcode) return null;
  const o = postcode.toUpperCase().trim().split(/\s+/)[0];
  if (!/^[A-Z]{1,2}[0-9][A-Z0-9]?$/.test(o)) return null;
  const street = address.replace(/^["'\s]+|["',\s]+$/g, '').split(',').pop()!.trim().replace(/^[0-9]+[a-z]?\s+/i, '').trim();
  if (!street) return null;
  const meta = await getOutcode(o);
  const name = meta && Object.keys(meta.streets).find((s) => slugify(s) === slugify(street));
  if (!name) return null;
  return (
    <p className="mt-4 text-sm">
      <Link href={`/street/${o}/${slugify(name)}`} className="font-medium text-teal-700 hover:underline">More about {titleCase(name)}: sold prices, stations, schools and nearby homes</Link>
    </p>
  );
}
