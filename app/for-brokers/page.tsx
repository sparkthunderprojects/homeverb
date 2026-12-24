export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarClock, Home, ListChecks, ShieldCheck } from 'lucide-react';
import { ProNav } from '@/components/pro/pro-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { PricingAndApply } from '@/components/broker/pricing-apply';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'For mortgage brokers | Homeverb',
  description: 'Meet UK home buyers who have already worked through their deposit, term and borrowing situation. For FCA-authorised mortgage brokers and appointed representatives.',
  alternates: { canonical: `${SITE_URL}/for-brokers` },
};

const props = [
  { Icon: ListChecks, title: 'Buyers who have done their sums', text: 'Before they ask for a broker, buyers set a deposit, term and fixed period against Bank of England average rates for their loan-to-value.' },
  { Icon: ShieldCheck, title: 'Complex cases flagged upfront', text: 'Buyers can say whether they are self-employed, a contractor, using a gifted deposit or have a credit blip, from 34 situations, so you see it before the first call.' },
  { Icon: Home, title: 'Tied to a live property search', text: 'Every enquiry comes with the home being looked at: its price, postcode and the buyer’s own figures.' },
  { Icon: CalendarClock, title: 'Predictable monthly pricing', text: 'A flat monthly fee for your patch. There is no bidding and no pay-per-lead auction.' },
];

export default function ForBrokersPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <ProNav />

      <section className="bg-[#0d3a3c] text-white">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
          <h1 className="max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">Stop chasing cold portal enquiries. Meet UK buyers who have already worked through their numbers.</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-200">Homeverb buyers set their deposit and term against Bank of England average rates and tell us about their borrowing situation, from a list of 34, before they ask a broker for help. You see all of it before you pick up the phone.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#pricing" className="rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[#0d3a3c] hover:bg-teal-50">See plans and apply</a>
            <Link href="/360/brokers" className="rounded-lg border border-white/35 px-5 py-3 text-[15px] font-semibold text-white hover:bg-white/10">How the broker directory works</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="why">
        <h2 id="why" className="text-3xl font-semibold tracking-tight">Why brokers use it</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {props.map(({ Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-200 p-5">
              <Icon className="h-6 w-6 text-teal-700" aria-hidden />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50" aria-labelledby="preview">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 id="preview" className="text-3xl font-semibold tracking-tight">What lands in your inbox</h2>
            <p className="mt-3 max-w-md text-slate-600">One enquiry, with the property and the buyer’s figures attached, so your first call starts from where they are.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-teal-800">New enquiry</p>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">Example only</span>
            </div>
            <p className="mt-3 text-lg font-semibold">3-Bed Semi, Bury BL8 — £265,000</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="text-slate-500">Deposit</dt><dd className="font-medium">£26,500 (10%, 90% LTV)</dd></div>
              <div><dt className="text-slate-500">Product and term</dt><dd className="font-medium">5-Year Fixed | 30-Year Term</dd></div>
              <div><dt className="text-slate-500">Borrowing profile</dt><dd className="font-medium">Limited company director (1 yr accounts)</dd></div>
            </dl>
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">The buyer agreed to share their details with an FCA-authorised broker. This is a made-up example.</p>
          </div>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6" aria-labelledby="plans">
        <h2 id="plans" className="text-3xl font-semibold tracking-tight">Plans</h2>
        <p className="mt-3 max-w-2xl text-slate-600">Founding places are opening in stages. We check every firm on the FCA Register before accepting it, and we confirm your plan and terms with you before anything is billed.</p>
        <div className="mt-10"><PricingAndApply /></div>
      </section>

      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-8 text-xs leading-relaxed text-slate-600 sm:px-6">
          <p><strong>Regulation.</strong> Homeverb is an introductory property platform. It is not an FCA-authorised mortgage adviser and does not give mortgage advice. Every partner broker must hold active FCA authorisation or be an appointed representative of an authorised firm, and we check this against the FCA Register. Buyers’ figures come from Bank of England averages and are illustrations, not affordability checks or offers.</p>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
