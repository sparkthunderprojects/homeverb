import { Apple } from 'lucide-react';

/** App store badges. Not live yet: hovering (or focusing) a badge shows "Coming soon". */
function Badge({ store }: { store: 'apple' | 'google' }) {
  const apple = store === 'apple';
  return (
    <button
      type="button"
      aria-disabled="true"
      title="Coming soon"
      aria-label={apple ? 'Download on the App Store, coming soon' : 'Get it on Google Play, coming soon'}
      className="group relative flex h-[46px] w-[150px] cursor-default items-center gap-2.5 overflow-hidden rounded-lg border border-white/40 bg-black px-3 text-left text-white outline-none focus-visible:ring-2 focus-visible:ring-white/70"
    >
      <span className="flex items-center gap-2.5 transition-opacity duration-200 group-hover:opacity-0 group-focus-visible:opacity-0">
        {apple ? (
          <Apple className="h-6 w-6 shrink-0 fill-white" aria-hidden />
        ) : (
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden>
            <path d="M3.6 2.4v19.2c0 .5.6.8 1 .5L21 12 4.6 1.9c-.4-.3-1 0-1 .5z" fill="#fff" />
          </svg>
        )}
        <span className="leading-none">
          <span className="block text-[9px] uppercase tracking-wide text-white/80">{apple ? 'Download on the' : 'Get it on'}</span>
          <span className="mt-0.5 block text-[17px] font-semibold tracking-tight">{apple ? 'App Store' : 'Google Play'}</span>
        </span>
      </span>
      <span className="absolute inset-0 flex items-center justify-center bg-teal-600 text-sm font-semibold opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
        Coming soon
      </span>
    </button>
  );
}

export function AppBadges() {
  return (
    <div className="flex flex-wrap gap-3">
      <Badge store="apple" />
      <Badge store="google" />
    </div>
  );
}
