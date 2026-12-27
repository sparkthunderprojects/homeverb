import Link from 'next/link';

/** Jobs are only shown to people who say they are relocating. This is the quiet way in. */
export function RelocatingLink({ place, href }: { place: string; href: string }) {
  if (!place) return null;
  return (
    <p className="mt-4 text-sm text-slate-600">
      Moving to {place} for work? <Link href={href} className="font-semibold text-teal-800 underline-offset-4 hover:underline" rel="nofollow">Show jobs near {place}</Link>
    </p>
  );
}
