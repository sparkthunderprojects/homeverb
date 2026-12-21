export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';

export const metadata: Metadata = { title: 'How Homeverb works | Homeverb', description: 'Our principles, where our data comes from and what the tools can and cannot tell you.' };

const P = ({ t, children }: { t: string; children: React.ReactNode }) => (<section className="mt-6"><h2 className="text-lg font-bold text-slate-900">{t}</h2><div className="mt-1 space-y-2 text-sm leading-relaxed text-slate-700">{children}</div></section>);

export default function About() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">How Homeverb works</h1>
        <p className="mt-2 text-slate-600">Homeverb is built to help you decide with facts. These are the rules we hold ourselves to.</p>
        <P t="No pressure tactics"><p>We don&apos;t show fake &ldquo;people viewing now&rdquo; banners or countdowns. If a number appears next to a home, it is something we can measure, such as how long it has been listed or how much the price has dropped.</p></P>
        <P t="Search results are sorted the way you choose"><p>Results follow the sort you pick. Nothing is moved up because someone paid for it.</p></P>
        <P t="Where the numbers come from"><p>Sold prices and the House Price Index come from HM Land Registry under the Open Government Licence. Crime figures come from data.police.uk and flood warnings from the Environment Agency. Each page names its source and its limits.</p></P>
        <P t="What our estimates can and can't do"><p>The &ldquo;price check&rdquo; compares an asking price with recent sales in the same postcode sector. The home value tool moves a past sale price in line with local price growth. Neither can see condition, size or improvements, so treat them as a starting point and not a valuation.</p></P>
        <P t="Sample data"><p>While Homeverb is in development, some listings are sample data. The footer says so, and we will remove it as real agents join.</p></P>
        <P t="Your data"><p>Saved homes stay on your device. Shared shortlists are open to anyone with the link, so only share the link with people you trust. Enquiries go to the agent you contact and nobody else.</p></P>
        <p className="mt-8 text-sm"><Link href="/properties" className="font-semibold text-teal-700 hover:underline">Start searching</Link></p>
      </main>
      <PublicFooter />
    </div>
  );
}
