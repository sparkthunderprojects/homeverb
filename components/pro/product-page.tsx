import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ProNav } from '@/components/pro/pro-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ProPrinciples } from '@/components/pro/pro-principles';
import { WorkspacePreview } from '@/components/pro/workspace-preview';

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
  goals?: { title: string; text: string }[];
  preview?: boolean;
  featuresTitle?: string;
  stepsTitle?: string;
  form?: { title: string; text: string; node: ReactNode };
  secondary?: { href: string; label: string };
  /** Optional picture for the top of the page. The page switches to a light hero with dark text. */
  /** A full-width picture across the top; the heading, buttons and preview sit under it on white. */
  topBanner?: { src: string; bg: string; position?: string; fit?: 'contain'; width?: number; height?: number };
  banner?: { src: string; bg: string; ink: string; dark?: boolean; from?: 'lg' | 'xl'; width?: number; height?: number; fade?: boolean };
};

export function ProductPage({ c }: { c: ProductContent }) {
  const light = (!!c.banner && !c.banner.dark) || !!c.topBanner;
  const ink = c.banner?.ink || '#0d3a3c';
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <ProNav />

      {c.topBanner && (
        <div className="h-[260px] w-full overflow-hidden sm:h-[380px] lg:h-[460px]" style={{ backgroundColor: c.topBanner.bg }}>
          <img src={c.topBanner.src} alt="" className={`h-full w-full ${c.topBanner.fit === 'contain' ? 'object-contain' : 'object-cover'}`} style={{ objectPosition: c.topBanner.position || 'center 75%' }} width={c.topBanner.width || 2400} height={c.topBanner.height || 1650} />
        </div>
      )}

      <section className={`relative overflow-hidden ${light ? '' : 'bg-[#0d3a3c] text-white'} ${c.topBanner ? 'border-b border-slate-200' : ''}`} style={c.banner ? { backgroundColor: c.banner.bg, color: c.banner.ink } : c.topBanner ? { backgroundColor: '#ffffff', color: ink } : undefined}>
        <div className={`relative ${c.banner ? (c.banner.from === 'xl' ? 'xl:grid xl:grid-cols-2' : 'lg:grid lg:grid-cols-2') : 'mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20'} ${c.preview ? 'grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]' : ''}`}>
          <div className={c.banner ? 'py-14 sm:py-20 lg:flex lg:flex-col lg:justify-center lg:py-12' : ''} style={c.banner ? { paddingLeft: 'max(1rem, calc((100vw - 72rem) / 2 + 1.5rem))', paddingRight: '1.5rem' } : undefined}>
            <p className={`text-sm font-medium ${light ? 'opacity-80' : 'text-teal-200'}`}>{c.kicker}</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">{c.title}</h1>
            {!c.banner && <p className={`mt-5 max-w-2xl text-lg leading-relaxed ${light ? 'opacity-90' : 'text-slate-200'}`}>{c.lead}</p>}
            {!c.banner && c.goals && (
              <ul className="mt-7 max-w-xl space-y-2.5">
                {c.goals.map((g) => (
                  <li key={g.title} className={`rounded-xl border px-4 py-3 ${light ? 'border-slate-200 bg-slate-50' : 'border-white/20 bg-white/10'}`}>
                    <span className="block font-semibold">{g.title}</span>
                    <span className={`block text-sm ${light ? 'text-slate-600' : 'text-teal-100/80'}`}>{g.text}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-9 flex flex-wrap items-center gap-3">
              {c.form ? (
                <a href="#join" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[#0d3a3c] transition hover:bg-teal-50">{c.signupLabel} <ArrowRight className="h-4 w-4" aria-hidden /></a>
              ) : (
                <>
                  <Link href={c.signup} className={`inline-flex items-center gap-2 rounded-lg px-5 py-3 text-[15px] font-semibold transition ${light ? 'text-white hover:opacity-90' : 'bg-white text-[#0d3a3c] hover:bg-teal-50'}`} style={light ? { backgroundColor: ink } : undefined}>{c.signupLabel} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
                  {!c.banner && <Link href={c.login} className={`rounded-lg border px-5 py-3 text-[15px] font-semibold transition ${light ? 'hover:bg-black/5' : 'border-white/35 text-white hover:bg-white/10'}`} style={light ? { borderColor: ink, color: ink } : undefined}>Sign in</Link>}
                </>
              )}
            </div>
            {!c.banner && <p className={`mt-5 text-sm ${light ? 'opacity-80' : 'text-slate-300'}`}>{c.who}</p>}
          </div>
          {c.preview && <div className="hidden lg:block"><WorkspacePreview /></div>}
          {c.banner && <div className={`hidden items-center justify-center p-6 ${c.banner.from === 'xl' ? 'xl:flex' : 'lg:flex'}`}><img src={c.banner.src} alt="" className="max-h-[560px] w-full object-contain" width={c.banner.width || 2400} height={c.banner.height || 1294} /></div>}
          {c.banner && <div className={`px-4 pb-10 ${c.banner.from === 'xl' ? 'h-64 xl:hidden' : 'h-56 lg:hidden'}`}><img src={c.banner.src} alt="" className="h-full w-full object-contain object-right" width={c.banner.width || 2400} height={c.banner.height || 1294} /></div>}
        </div>
      </section>

      {c.banner && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14" aria-label="About this page">
          <p className="max-w-3xl text-lg leading-relaxed text-slate-700">{c.lead}</p>
          {c.goals && (
            <ul className="mt-7 grid gap-3 md:grid-cols-3">
              {c.goals.map((g) => (
                <li key={g.title} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <span className="block font-semibold text-slate-900">{g.title}</span>
                  <span className="block text-sm text-slate-600">{g.text}</span>
                </li>
              ))}
            </ul>
          )}
          {!c.form && (
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={c.login} className="rounded-lg border border-slate-300 px-5 py-3 text-[15px] font-semibold text-slate-800 transition hover:bg-slate-50">Sign in</Link>
            </div>
          )}
          <p className="mt-5 text-sm text-slate-600">{c.who}</p>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="what">
        <h2 id="what" className="max-w-2xl text-3xl font-semibold tracking-tight">{c.featuresTitle || 'What you get'}</h2>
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
          <h2 id="start" className="text-3xl font-semibold tracking-tight">{c.stepsTitle || 'Getting started'}</h2>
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

      {c.form && (
        <section id="join" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6" aria-labelledby="joinh">
          <h2 id="joinh" className="text-3xl font-semibold tracking-tight">{c.form.title}</h2>
          <p className="mb-8 mt-3 max-w-2xl text-slate-600">{c.form.text}</p>
          {c.form.node}
        </section>
      )}

      <ProPrinciples />

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-[#0d3a3c] px-8 py-10 text-white">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{c.form ? 'Not for you?' : 'Ready to start?'}</h2>
            <p className="mt-1 text-slate-300">{c.form ? 'See the other Homeverb 360 accounts.' : 'Create an account and go live once your business is approved.'}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {!c.form && <Link href={c.signup} className="rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[#0d3a3c] hover:bg-teal-50">{c.signupLabel}</Link>}
            <Link href={c.other.href} className="rounded-lg border border-white/35 px-5 py-3 text-[15px] font-semibold hover:bg-white/10">{c.other.label}</Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
