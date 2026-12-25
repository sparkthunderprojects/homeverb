'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Check, Circle } from 'lucide-react';

type Step = { done: boolean; title: string; body: React.ReactNode };

/** Getting started checklist for a new agency. Shown on the overview until the agency is approved, has a live feed and listings. */
export function GetStarted({ approved, feedUrl, imported, listingCount, profileGaps }: {
  approved: boolean;
  feedUrl: string | null;
  imported: boolean;
  listingCount: number;
  profileGaps: string[];
}) {
  const [copied, setCopied] = useState(false);
  const message = feedUrl
    ? `Hello,\n\nI would like to send our property listings to Homeverb. Please set up a BLM feed from our system to this private address:\n\n${feedUrl}\n\nSend the full file each time, as a .blm file or a .zip with the .blm and photos, using POST. Properties missing from the file are taken off Homeverb; sold and let ones stay.\n\nThank you.`
    : '';
  async function copy() {
    try { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }
  const linkCls = 'ag-action underline underline-offset-4';
  const connected = imported || listingCount > 0;
  const steps: Step[] = [
    { done: true, title: 'Agency claimed', body: 'Your account is linked to your agency.' },
    {
      done: approved,
      title: approved ? 'Agency approved' : 'Waiting for approval',
      body: approved ? 'Your listings can go public.' : 'We approve straight away when your confirmed email matches your agency website. Otherwise we check the claim by hand, and your listings stay private until then.',
    },
    {
      done: connected,
      title: connected ? 'Listings connected' : 'Connect your listings',
      body: connected ? <>{listingCount} {listingCount === 1 ? 'listing is' : 'listings are'} on Homeverb. <Link href="/dashboard/feeds" className={linkCls}>Feed settings</Link></> : feedUrl ? (
        <>
          <span>Your private feed address is ready. Send your software supplier the message below, or <Link href="/dashboard/feeds" className={linkCls}>upload a file yourself</Link>. Your software team can read the <a href="https://homeverb.co.uk/feed-guide" className={linkCls}>feed guide</a>.</span>
          <span className="mt-2 flex flex-wrap items-center gap-3">
            <button type="button" onClick={copy} className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50" style={{ borderRadius: 3 }}>{copied ? 'Copied' : 'Copy message for my supplier'}</button>
            <a className={`text-sm ${linkCls}`} href={`mailto:?subject=${encodeURIComponent('Homeverb property feed')}&body=${encodeURIComponent(message)}`}>Open in my email</a>
          </span>
        </>
      ) : <Link href="/dashboard/feeds" className={linkCls}>Set up your feed address</Link>,
    },
    {
      done: profileGaps.length === 0,
      title: profileGaps.length === 0 ? 'Agency page complete' : 'Finish your agency page',
      body: profileGaps.length === 0 ? 'Your public page has a logo, cover photo and description.' : <>Add {profileGaps.slice(0, 3).join(', ')}. <Link href="/dashboard/profile" className={linkCls}>Complete profile</Link></>,
    },
  ];
  return (
    <section className="mb-8 border-y py-5 ag-rule" aria-label="Getting started">
      <h2 className="ag-display text-xl font-semibold text-slate-900">Getting started</h2>
      <ol className="mt-3 divide-y divide-slate-100">
        {steps.map((s) => (
          <li key={s.title} className="grid grid-cols-[22px_1fr] gap-3 py-3">
            {s.done ? <Check className="mt-0.5 h-[18px] w-[18px] text-teal-700" aria-label="Done" /> : <Circle className="mt-0.5 h-[18px] w-[18px] text-slate-300" aria-label="To do" />}
            <div className="text-sm text-slate-600"><p className="font-medium text-slate-900">{s.title}</p><p className="mt-0.5 flex flex-col">{s.body}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
