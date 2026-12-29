import Link from 'next/link';
import { FileText, Home, Landmark } from 'lucide-react';
import { HomeverbLogo } from '@/components/brand/logo';

export type Audience = 'agents' | 'brokers' | 'conveyancers' | 'general';

const ROLES = [
  { key: 'agents', label: 'Estate agents', line: 'Listings, enquiries, viewings and offers.', Icon: Home, signin: '/dashboard/login', signup: '/dashboard/signup' },
  { key: 'brokers', label: 'Mortgage brokers', line: 'Leads, appointments and cases from buyers who chose you.', Icon: Landmark, signin: '/broker/login', signup: '/broker/signup' },
  { key: 'conveyancers', label: 'Conveyancers', line: 'Your firm profile and the enquiries sent to it.', Icon: FileText, signin: '/login?redirect=/conveyancers/manage', signup: '/conveyancers/join' },
] as const;

/** Echoes the 360 mark: faint concentric rings behind the page. */
function Rings() {
  return (
    <svg aria-hidden viewBox="0 0 600 600" className="pointer-events-none absolute left-1/2 -top-64 h-[1300px] w-[1300px] -translate-x-1/2 text-white/[0.06]" fill="none" stroke="currentColor" strokeWidth="1.2">
      <circle cx="300" cy="300" r="120" /><circle cx="300" cy="300" r="190" /><circle cx="300" cy="300" r="260" />
      <circle cx="300" cy="300" r="290" strokeDasharray="2 10" />
    </svg>
  );
}

/**
 * Sign-in and sign-up layout for agents, brokers and conveyancers: a dark page, three role cards
 * (the current one lit, the others link to the same screen for that role) and the form in a white card.
 * Without a role (password reset, general account) it shows just the form.
 */
export function AuthShell({ audience, title, subtitle, children, footer, mode = 'signin' }: { audience: Audience; title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode; mode?: 'signin' | 'signup' }) {
  const pro = audience !== 'general';
  return (
    <div className="relative flex min-h-screen flex-col items-center overflow-hidden bg-[#0d3a3c] bg-[radial-gradient(ellipse_at_50%_0%,#17686a_0%,#0d3a3c_45%,#081f21_100%)] px-4 pb-8 pt-10 text-white sm:pt-12">
      <Rings />
      <Link href={pro ? '/360' : '/'} className="relative flex items-center gap-3" aria-label={pro ? 'Homeverb 360' : 'Homeverb home'}>
        <HomeverbLogo tone="light" height={30} />
        {pro && <span className="rounded-md border border-white/50 px-2 py-0.5 text-sm font-semibold tracking-wide text-white">360</span>}
      </Link>

      <h1 className="relative mt-8 text-center text-3xl font-semibold tracking-tight sm:mt-10 sm:text-4xl">{title}</h1>
      <p className="relative mt-2.5 max-w-lg text-center text-base text-teal-100/90">{subtitle}</p>

      {pro && (
        <nav aria-label="Choose how you work with Homeverb" className="relative mt-8 grid w-full max-w-[728px] gap-3 sm:grid-cols-3 sm:gap-4">
          {ROLES.map(({ key, label, line, Icon, signin, signup }) => {
            const on = key === audience;
            return (
              <Link
                key={key}
                href={mode === 'signup' ? signup : signin}
                aria-current={on ? 'page' : undefined}
                className={`flex flex-col gap-2.5 rounded-2xl border p-4 transition sm:gap-3 sm:p-5 ${on ? 'border-teal-300 bg-teal-300/10' : 'border-white/20 bg-white/5 hover:border-white/40 hover:bg-white/10'}`}
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-[10px] ${on ? 'bg-teal-300 text-[#0b3234]' : 'bg-white/10 text-white'}`}>
                  <Icon className="h-[22px] w-[22px]" aria-hidden />
                </span>
                <span className="text-base font-semibold">{label}</span>
                <span className="text-[13.5px] leading-snug text-teal-50/80">{line}</span>
              </Link>
            );
          })}
        </nav>
      )}

      <div className={`relative mt-6 w-full rounded-[20px] bg-white p-6 text-slate-900 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)] sm:p-9 ${pro && footer ? 'max-w-[728px] lg:grid lg:grid-cols-[1fr_240px] lg:gap-9' : pro ? 'max-w-[480px]' : 'max-w-[460px]'}`}>
        <div>{children}</div>
        {footer && (
          <div className="mt-6 space-y-3 border-t border-slate-200 pt-6 text-sm leading-relaxed text-slate-600 lg:mt-0 lg:flex lg:flex-col lg:justify-center lg:border-l lg:border-t-0 lg:pl-9 lg:pt-0">{footer}</div>
        )}
      </div>

      <p className="relative mt-auto pt-10 text-center text-[13px] text-teal-100/70">
        {pro ? 'Looking for a home? ' : 'Back to '}<Link href="/" className="font-semibold text-white underline-offset-4 hover:underline">Homeverb</Link>
        <span aria-hidden> &nbsp;·&nbsp; </span><Link href="/privacy" className="hover:text-white">Privacy</Link>
        <span aria-hidden> &nbsp;·&nbsp; </span><Link href="/cookies" className="hover:text-white">Cookies</Link>
      </p>
    </div>
  );
}

export const authInput = 'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#124E50] focus:ring-4 focus:ring-[#124E50]/10';
export const authLabel = 'mb-1.5 block text-sm font-medium text-slate-800';
export const authButton = 'w-full rounded-lg bg-[#124E50] px-4 py-3 text-[15px] font-semibold text-white transition hover:opacity-90 focus:outline-none focus:ring-4 focus:ring-[#124E50]/25 disabled:opacity-60';
export const authError = 'mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700';
export const authLink = 'font-semibold text-teal-700 underline-offset-4 hover:underline';
