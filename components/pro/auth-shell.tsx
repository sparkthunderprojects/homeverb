import Link from 'next/link';
import { Check } from 'lucide-react';
import { HomeverbLogo } from '@/components/brand/logo';

export type Audience = 'agents' | 'brokers' | 'general';

const COPY: Record<Audience, { kicker: string; headline: string; points: string[] }> = {
  general: {
    kicker: 'Your Homeverb account',
    headline: 'Get back to your account.',
    points: [],
  },
  agents: {
    kicker: 'Homeverb 360 for estate agents',
    headline: 'Every enquiry, viewing and offer in one place.',
    points: [
      'Enquiries, viewing requests and offers in a single inbox',
      'Listings from your property software, kept up to date automatically',
      'Valuation requests and reviews on your own agency page',
    ],
  },
  brokers: {
    kicker: 'Homeverb 360 for mortgage brokers',
    headline: 'Meet buyers who are already looking for a home.',
    points: [
      'Buyers choose your firm and share their details with you only',
      'Your firm is checked against the FCA Register',
      'A leads pipeline from first enquiry to completion',
    ],
  },
};

/** Echoes the 360 mark: faint concentric rings behind the dark panel. */
function Rings() {
  return (
    <svg aria-hidden viewBox="0 0 600 600" className="pointer-events-none absolute -bottom-40 -right-40 h-[560px] w-[560px] text-white/[0.07]" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="300" cy="300" r="120" /><circle cx="300" cy="300" r="190" /><circle cx="300" cy="300" r="260" />
      <circle cx="300" cy="300" r="290" strokeDasharray="2 10" />
    </svg>
  );
}

/** Two-panel layout used by every agent and broker sign-in and sign-up screen. */
export function AuthShell({ audience, title, subtitle, children, footer }: { audience: Audience; title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const c = COPY[audience];
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[5fr_6fr]">
      <aside className="relative flex flex-col overflow-hidden bg-[#0d3a3c] px-6 py-8 text-white sm:px-10 lg:px-14 lg:py-14">
        <Rings />
        <Link href={audience === 'general' ? '/' : `/360/${audience}`} className="relative flex w-fit items-center gap-3" aria-label={audience === 'general' ? 'Homeverb home' : 'Homeverb 360'}>
          <HomeverbLogo tone="light" height={28} />
          {audience !== 'general' && <span className="rounded-md border border-white/30 px-2 py-0.5 text-sm font-semibold tracking-wide text-white">360</span>}
        </Link>
        <div className="relative my-8 max-w-md lg:my-auto lg:py-16">
          <p className="text-sm font-medium text-teal-200">{c.kicker}</p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{c.headline}</h2>
          {c.points.length > 0 && <ul className="mt-8 hidden space-y-4 lg:block">
            {c.points.map((p) => (
              <li key={p} className="flex gap-3 text-[15px] leading-snug text-slate-200">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" aria-hidden />{p}
              </li>
            ))}
          </ul>}
        </div>
        <p className="relative hidden text-xs text-slate-400 lg:block">{audience === 'general' ? 'Back to' : 'Looking for a home? Go to'} <Link href="/" className="underline underline-offset-2 hover:text-white">Homeverb</Link></p>
      </aside>

      <main className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 space-y-2 border-t border-slate-200 pt-6 text-sm text-slate-600">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

export const authInput = 'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#124E50] focus:ring-4 focus:ring-[#124E50]/10';
export const authLabel = 'mb-1.5 block text-sm font-medium text-slate-800';
export const authButton = 'w-full rounded-lg bg-[#124E50] px-4 py-3 text-[15px] font-semibold text-white transition hover:opacity-90 focus:outline-none focus:ring-4 focus:ring-[#124E50]/25 disabled:opacity-60';
export const authError = 'mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700';
export const authLink = 'font-semibold text-teal-700 underline-offset-4 hover:underline';
