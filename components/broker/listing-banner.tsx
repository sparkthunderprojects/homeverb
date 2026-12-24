import Link from 'next/link';
import { isListed } from '@/lib/broker-ws';

/** Shown on workspace pages until the firm is verified and listed. */
export function ListingBanner({ firm }: { firm: { status: string; listing_status: string } }) {
  if (isListed(firm)) return null;
  const msg = firm.status === 'pending' ? 'Your firm is waiting for the FCA Register check. You can already use the workspace.'
    : firm.status === 'rejected' ? 'We could not verify this firm. Check the FCA number on your firm profile.'
    : firm.status === 'suspended' ? 'This firm is suspended and hidden.'
    : 'You are verified, but not showing in search results yet. Subscribe to appear in broker search and in agent referral lists.';
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md bg-amber-100 px-4 py-2.5 text-sm text-amber-950">
      <span>{msg}</span>
      <Link href="/broker/start" className="font-semibold underline underline-offset-2">See setup steps</Link>
    </div>
  );
}
