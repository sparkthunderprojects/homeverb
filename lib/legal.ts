import { CONTACT_EMAIL } from '@/lib/site';

/**
 * Who is legally responsible for the site. Fill these in Cloudflare Pages (Settings, Variables) or edit the fallbacks:
 * NEXT_PUBLIC_LEGAL_NAME, NEXT_PUBLIC_COMPANY_NUMBER, NEXT_PUBLIC_LEGAL_ADDRESS, NEXT_PUBLIC_ICO_NUMBER, NEXT_PUBLIC_CONTACT_EMAIL.
 * Anything left empty is simply not shown on the legal pages.
 */
export const LEGAL = {
  name: process.env.NEXT_PUBLIC_LEGAL_NAME || 'Homeverb',
  companyNumber: process.env.NEXT_PUBLIC_COMPANY_NUMBER || '',
  address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS || '',
  icoNumber: process.env.NEXT_PUBLIC_ICO_NUMBER || '',
  email: CONTACT_EMAIL,
};

export const LEGAL_PAGES: { href: string; title: string; blurb: string }[] = [
  { href: '/privacy', title: 'Privacy policy', blurb: 'What personal information we collect, why, who sees it, how long we keep it and your rights.' },
  { href: '/cookies', title: 'Cookies and device storage', blurb: 'Exactly what is stored on your device and why. No advertising or tracking.' },
  { href: '/terms', title: 'Terms of use', blurb: 'The rules for using Homeverb, including accounts, listings, tools and our responsibilities.' },
  { href: '/terms/professionals', title: 'Terms for agents and brokers', blurb: 'The agreement for estate agents, letting agents and mortgage brokers who use Homeverb.' },
  { href: '/complaints', title: 'Complaints and data requests', blurb: 'How to complain, report a listing, make a data request or tell us about content to remove.' },
  { href: '/data-sources', title: 'Data sources and licences', blurb: 'Where our maps, prices and area data come from, and the licences that apply.' },
  { href: '/accessibility', title: 'Accessibility statement', blurb: 'What we do to make Homeverb usable by everyone, and how to tell us about a problem.' },
];
