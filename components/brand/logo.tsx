/* eslint-disable @next/next/no-img-element */
/** Homeverb logo. `tone="light"` is the white-lettered version for dark backgrounds. */
export function HomeverbLogo({ className, tone = 'dark', height = 32 }: { className?: string; tone?: 'dark' | 'light'; height?: number }) {
  return (
    <img
      src={tone === 'light' ? '/logo-light.png' : '/logo.png'}
      alt="Homeverb"
      width={Math.round(height * 6.19)}
      height={height}
      className={className}
      style={{ height, width: 'auto' }}
    />
  );
}
