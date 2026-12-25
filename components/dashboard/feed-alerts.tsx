import Link from 'next/link';
import { explainAttempt, daysSince, QUIET_DAYS } from '@/lib/feeds/explain';

type Attempt = { created_at: string; status: number; error: string | null } | null;

/** Warnings about the feed: nothing received for a while, or the latest upload was rejected. Shown to the agency only. */
export function FeedAlerts({ lastImportAt, attempt }: { lastImportAt: string | null; attempt: Attempt }) {
  const quiet = daysSince(lastImportAt);
  const showQuiet = lastImportAt != null && quiet != null && quiet >= QUIET_DAYS;
  const showAttempt = attempt && (!lastImportAt || new Date(attempt.created_at) > new Date(lastImportAt));
  if (!showQuiet && !showAttempt) return null;
  const ex = showAttempt ? explainAttempt(attempt!.status, attempt!.error) : null;
  const link = 'underline underline-offset-4';
  return (
    <div className="mb-6 space-y-3" role="status">
      {showAttempt && ex && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" style={{ borderRadius: 3 }}>
          <p className="font-semibold">A file was rejected on {new Date(attempt!.created_at).toLocaleString('en-GB')}.</p>
          <p className="mt-0.5">{ex.what}{ex.fix ? ` ${ex.fix}` : ''}</p>
          <p className="mt-1"><Link href="/dashboard/feeds" className={link}>Open Property feed</Link></p>
        </div>
      )}
      {showQuiet && (
        <div className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" style={{ borderRadius: 3 }}>
          <p className="font-semibold">No file has reached Homeverb for {quiet} days.</p>
          <p className="mt-0.5">Your listings may be out of date. Check your software is still set to send the feed to your address, or upload a file yourself.</p>
          <p className="mt-1"><Link href="/dashboard/feeds" className={link}>Open Property feed</Link> · <a href="https://homeverb.co.uk/feed-guide" className={link}>Feed guide</a></p>
        </div>
      )}
    </div>
  );
}
