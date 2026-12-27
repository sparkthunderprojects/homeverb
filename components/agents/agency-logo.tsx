/** Agency logo, always shown where the agency appears. Falls back to the agency's initials only when no logo has been uploaded. */
export function AgencyLogo({ name, logo, size = 40, className = '' }: { name?: string | null; logo?: string | null; size?: number; className?: string }) {
  const initials = (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-slate-200 bg-white ${className}`}
      style={{ width: size, height: size }}
      aria-hidden={logo ? undefined : true}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={name ? `${name} logo` : 'Agency logo'} loading="lazy" className="h-full w-full object-contain p-1" />
      ) : (
        <span className="font-extrabold text-[#124E50]" style={{ fontSize: Math.round(size * 0.38) }}>{initials}</span>
      )}
    </span>
  );
}
