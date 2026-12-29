/** Simple flat illustrations for the guides pages (no images to host or load). */

export const CATEGORY_STYLE: Record<string, { bg: string; fg: string; chip: string; chipText: string; mid: string }> = {
  Buying: { bg: '#d9f2ee', fg: '#0f5f5a', chip: '#d9f2ee', chipText: '#0f5f5a', mid: '#0d9488' },
  Selling: { bg: '#dcebf7', fg: '#1e4e79', chip: '#dcebf7', chipText: '#1e4e79', mid: '#3b82c4' },
  Renting: { bg: '#fbe0d8', fg: '#9a3a22', chip: '#fbe0d8', chipText: '#9a3a22', mid: '#e0684a' },
  Mortgages: { bg: '#fde7c2', fg: '#8a4b08', chip: '#fde7c2', chipText: '#8a4b08', mid: '#d97706' },
};
export const styleFor = (c: string) => CATEGORY_STYLE[c] || CATEGORY_STYLE.Buying;

export function MiniHouses({ main, accent, width = 96 }: { main: string; accent: string; width?: number }) {
  return (
    <svg viewBox="0 0 120 90" width={width} aria-hidden="true" focusable="false">
      <rect x="14" y="40" width="64" height="44" fill={main} />
      <path d="M8 42L46 12l38 30z" fill={accent} />
      <rect x="38" y="58" width="16" height="26" fill="#fff" />
      <rect x="20" y="48" width="12" height="12" fill="#fff" opacity=".8" />
      <rect x="60" y="48" width="12" height="12" fill="#fff" opacity=".8" />
      <rect x="82" y="56" width="26" height="28" fill={accent} opacity=".7" />
      <path d="M78 58l17-14 17 14z" fill={main} />
      <circle cx="104" cy="22" r="8" fill="#fbbf24" />
    </svg>
  );
}

export function HeroArt() {
  return (
    <svg viewBox="-10 0 540 330" className="h-auto w-full" aria-hidden="true" focusable="false">
      <rect x="-10" y="270" width="540" height="60" fill="#bfe6df" />
      <circle cx="430" cy="70" r="34" fill="#fcd34d" />
      <path d="M60 270V150l90-70 90 70v120z" fill="#fff" />
      <path d="M42 156L150 66l108 90-14 14-94-78-94 78z" fill="#124E50" />
      <rect x="120" y="200" width="60" height="70" fill="#0d9488" />
      <rect x="82" y="170" width="28" height="30" fill="#d9f2ee" />
      <rect x="190" y="170" width="28" height="30" fill="#d9f2ee" />
      <circle cx="168" cy="238" r="4" fill="#fcd34d" />
      <path d="M260 270V190l70-52 70 52v80z" fill="#fde7c2" />
      <path d="M246 196l84-64 84 64-10 12-74-56-74 56z" fill="#0d9488" />
      <rect x="310" y="218" width="40" height="52" fill="#124E50" />
      <rect x="278" y="200" width="22" height="24" fill="#fff" />
      <rect x="362" y="200" width="22" height="24" fill="#fff" />
      <rect x="420" y="190" width="70" height="80" fill="#cfe5f5" />
      <path d="M412 192l43-34 43 34z" fill="#124E50" />
      <rect x="440" y="230" width="22" height="40" fill="#fff" />
      <circle cx="14" cy="236" r="30" fill="#2f9e8f" />
      <rect x="11" y="250" width="6" height="22" fill="#7c5a3a" />
      <circle cx="500" cy="248" r="22" fill="#2f9e8f" />
    </svg>
  );
}

export const PATHS = [
  { title: "I'm saving for my first home", text: 'Deposits, schemes, and what to budget', href: '/guides/first-time-buyer-guide', cat: 'Buying' },
  { title: "I've found a home to buy", text: 'Offers, surveys, conveyancing, completion', href: '#buying', cat: 'Buying' },
  { title: "I'm selling my home", text: 'Agents, getting ready, costs and tax', href: '#selling', cat: 'Selling' },
  { title: "I'm renting a home", text: 'Your rights, deposits and checklists', href: '#renting', cat: 'Renting' },
];
export const PATH_STYLE = [
  { bg: '#d9f2ee', t: '#124E50', m: '#0d9488' }, { bg: '#fde7c2', t: '#8a4b08', m: '#d97706' },
  { bg: '#dcebf7', t: '#1e4e79', m: '#3b82c4' }, { bg: '#fbe0d8', t: '#9a3a22', m: '#e0684a' },
];
