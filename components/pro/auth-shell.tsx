import Link from 'next/link';
import { Building2, FileText, Home, Landmark } from 'lucide-react';
import { HomeverbLogo } from '@/components/brand/logo';
import { CONVEYANCER_ORIGIN } from '@/lib/hosts';

export type Audience = 'agents' | 'brokers' | 'conveyancers' | 'housebuilders' | 'general';

const ROLES = [
  { key: 'agents', label: 'Estate agents', line: 'Listings, enquiries, viewings and offers.', Icon: Home, signin: '/dashboard/login', signup: '/dashboard/signup' },
  { key: 'brokers', label: 'Mortgage brokers', line: 'Leads, appointments and cases from buyers who chose you.', Icon: Landmark, signin: '/broker/login', signup: '/broker/signup' },
  { key: 'conveyancers', label: 'Conveyancers', line: 'Your firm profile and the enquiries sent to it.', Icon: FileText, signin: `${CONVEYANCER_ORIGIN}/login?redirect=/conveyancers/manage`, signup: `${CONVEYANCER_ORIGIN}/conveyancers/join` },
  { key: 'housebuilders', label: 'House builders', line: 'Your developments, plots and the buyers interested in them.', Icon: Building2, signin: '/housebuilders/login', signup: '/360/housebuilders' },
] as const;

/** Each role uses the colours and picture from its own 360 banner (same values as the 360 product pages). */
const THEMES = {
  agents: { bg: '#ff8a6b', ink: '#1c1033', art: '/360/banner-agents-coral.webp' },
  brokers: { bg: '#8dd252', ink: '#0b2540', art: '/360/banner-mortgage-wide.webp' },
  conveyancers: { bg: '#feb000', ink: '#1b1340', art: '/360/banner-conveyancers-wide.webp' },
  housebuilders: { bg: '#b39bff', ink: '#15100c', art: '/360/banner-housebuilders-violet.webp' },
} as const;

/** Echoes the 360 mark: faint concentric rings behind the page (account pages without a role). */
function Rings() {
  return (
    <svg aria-hidden viewBox="0 0 600 600" className="pointer-events-none absolute left-1/2 -top-64 h-[1300px] w-[1300px] -translate-x-1/2 text-white/[0.06]" fill="none" stroke="currentColor" strokeWidth="1.2">
      <circle cx="300" cy="300" r="120" /><circle cx="300" cy="300" r="190" /><circle cx="300" cy="300" r="260" />
      <circle cx="300" cy="300" r="290" strokeDasharray="2 10" />
    </svg>
  );
}

/**
 * Sign-in and sign-up layout for agents, brokers and conveyancers. Each role gets its own coloured page
 * (its 360 banner colour and picture); the three role cards switch between them and the form sits in a white card.
 * Without a role (password reset, general account) it is the dark teal page with just the form.
 */
export function AuthShell({ audience, title, subtitle, children, footer, mode = 'signin' }: { audience: Audience; title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode; mode?: 'signin' | 'signup' }) {
  const pro = audience !== 'general';
  const theme = pro ? THEMES[audience as keyof typeof THEMES] : null;
  const wrapStyle = theme ? ({ backgroundColor: theme.bg, color: theme.ink, '--auth-accent': theme.ink } as React.CSSProperties) : undefined;
  return (
    <div
      className={`relative flex min-h-screen flex-col items-center overflow-hidden px-4 pb-8 pt-10 sm:pt-12 ${theme ? '' : 'bg-[#0d3a3c] bg-[radial-gradient(ellipse_at_50%_0%,#17686a_0%,#0d3a3c_45%,#081f21_100%)] text-white'}`}
      style={wrapStyle}
    >
      {!theme && <Rings />}
      {theme && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={theme.art} alt="" aria-hidden className="pointer-events-none absolute -bottom-10 right-4 hidden w-[600px] max-w-none select-none xl:block 2xl:right-[6%]" />
      )}
      <Link href={pro ? '/360' : '/'} className={`relative flex items-center gap-3`} aria-label={pro ? 'Homeverb 360' : 'Homeverb home'}>
        <HomeverbLogo tone={theme ? 'dark' : 'light'} height={26} />
        {pro && <span className="rounded-md border px-2 py-0.5 text-sm font-semibold tracking-wide" style={{ borderColor: theme!.ink, color: theme!.ink }}>360</span>}
      </Link>

      <h1 className="relative mt-8 text-center text-3xl font-semibold tracking-tight sm:mt-10 sm:text-4xl">{title}</h1>
      <p className={`relative mt-2.5 max-w-lg text-center text-base ${theme ? 'opacity-85' : 'text-teal-100/90'}`}>{subtitle}</p>

      {pro && (
        <nav aria-label="Choose how you work with Homeverb" className="relative mt-8 grid w-full max-w-[960px] gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {ROLES.map(({ key, label, line, Icon, signin, signup }) => {
            const on = key === audience;
            const t = THEMES[key];
            return (
              <Link
                key={key}
                href={mode === 'signup' ? signup : signin}
                aria-current={on ? 'page' : undefined}
                className={`flex flex-col gap-2.5 rounded-2xl border-2 p-4 transition sm:gap-3 sm:p-5 ${on ? 'glass-auth' : 'glass-auth-soft hover:bg-white/45'}`}
                style={on ? { borderColor: theme!.ink, borderWidth: 2 } : undefined}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-[10px]" style={on ? { backgroundColor: theme!.ink, color: '#fff' } : { backgroundColor: t.ink, color: '#fff', opacity: 0.88 }}>
                  <Icon className="h-[22px] w-[22px]" aria-hidden />
                </span>
                <span className="text-base font-semibold" style={{ color: theme!.ink }}>{label}</span>
                <span className="text-[13.5px] leading-snug" style={{ color: theme!.ink, opacity: 0.85 }}>{line}</span>
              </Link>
            );
          })}
        </nav>
      )}

      <div className={`relative mt-6 w-full rounded-[20px] p-6 text-slate-900 sm:p-9 ${theme ? 'glass-auth' : 'bg-white shadow-[0_30px_70px_-30px_rgba(0,0,0,0.55)]'} ${pro && footer ? 'max-w-[728px] lg:grid lg:grid-cols-[1fr_240px] lg:gap-9' : pro ? 'max-w-[480px]' : 'max-w-[460px]'}`}>
        <div>{children}</div>
        {footer && (
          <div className="mt-6 space-y-3 border-t border-slate-900/10 pt-6 text-sm leading-relaxed text-slate-700 lg:mt-0 lg:flex lg:flex-col lg:justify-center lg:border-l lg:border-slate-900/10 lg:border-t-0 lg:pl-9 lg:pt-0">{footer}</div>
        )}
      </div>

      <p className={`relative mt-auto pt-10 text-center text-[13px] ${theme ? 'opacity-80' : 'text-teal-100/70'}`}>
        {pro ? 'Looking for a home? ' : 'Back to '}<Link href="/" className="font-semibold underline-offset-4 hover:underline">Homeverb</Link>
        <span aria-hidden> &nbsp;·&nbsp; </span><Link href="/privacy" className="hover:underline">Privacy</Link>
        <span aria-hidden> &nbsp;·&nbsp; </span><Link href="/cookies" className="hover:underline">Cookies</Link>
      </p>
    </div>
  );
}

export const authInput = 'w-full rounded-lg border border-slate-300/80 bg-white/75 px-3.5 py-3 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[var(--auth-accent,#124E50)] focus:ring-4 focus:ring-black/10';
export const authLabel = 'mb-1.5 block text-sm font-medium text-slate-800';
export const authButton = 'w-full rounded-lg bg-[var(--auth-accent,#124E50)] px-4 py-3 text-[15px] font-semibold text-white transition hover:opacity-90 focus:outline-none focus:ring-4 focus:ring-black/20 disabled:opacity-60';
export const authError = 'mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700';
export const authLink = 'font-semibold text-[var(--auth-accent,#0f766e)] underline underline-offset-4 hover:underline';
