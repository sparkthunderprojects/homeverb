import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ProNav } from '@/components/pro/pro-nav';
import { PublicFooter } from '@/components/layout/public-footer';

export type ProductContent = {
  kicker: string;
  title: string;
  lead: string;
  who: string;
  signup: string;
  login: string;
  signupLabel: string;
  features: { title: string; text: string }[];
  steps: { title: string; text: string }[];
  note?: string;
  other: { href: string; label: string };
};

export function ProductPage({ c }: { c: ProductContent }) {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <ProNav />

      <section className="bg-[#0d3a3c] text-white">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
          <p className="text-sm font-medium text-teal-200">{c.kicker}</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">{c.title}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-200">{c.lead}</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href={c.signup} className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[#0d3a3c] transition hover:bg-teal-50">{c.signupLabel} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            <Link href={c.login} className="rounded-lg border border-white/35 px-5 py-3 text-[15px] font-semibold text-white transition hover:bg-white/10">Sign in</Link>
          </div>
          <p className="mt-5 text-sm text-slate-300">{c.who}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="what">
        <h2 id="what" className="max-w-2xl text-3xl font-semibold tracking-tight">What you get</h2>
        <dl className="mt-10 grid gap-x-12 gap-y-9 md:grid-cols-2">
          {c.features.map((f) => (
            <div key={f.title} className="border-t border-slate-200 pt-5">
              <dt className="text-lg font-semibold">{f.title}</dt>
              <dd className="mt-2 leading-relaxed text-slate-600">{f.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-slate-50" aria-labelledby="start">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 id="start" className="text-3xl font-semibold tracking-tight">Getting started</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-4">
            {c.steps.map((s, i) => (
              <li key={s.title}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#124E50] text-sm font-semibold text-white">{i + 1}</span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
          {c.note && <p className="mt-10 max-w-3xl text-sm leading-relaxed text-slate-600">{c.note} <Link href="/terms/professionals" className="font-semibold text-teal-700 underline-offset-4 hover:underline">Terms for agents and brokers</Link></p>}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-[#0d3a3c] px-8 py-10 text-white">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Ready to start?</h2>
            <p className="mt-1 text-slate-300">It takes a few minutes to set up your account.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={c.signup} className="rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[#0d3a3c] hover:bg-teal-50">{c.signupLabel}</Link>
            <Link href={c.other.href} className="rounded-lg border border-white/35 px-5 py-3 text-[15px] font-semibold hover:bg-white/10">{c.other.label}</Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
