export const runtime = 'edge';
import type { Metadata } from 'next';
import { ProductPage, type ProductContent } from '@/components/pro/product-page';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Homeverb 360 for commercial agents | Homeverb',
  description: 'List offices, shops and industrial space priced per sq ft, appear in the commercial agent search and receive enquiries directly.',
  alternates: { canonical: `${SITE_URL}/360/commercial` },
};

const content: ProductContent = {
  banner: { src: '/360/banner-commercial-wide.webp', bg: '#6cd3ff', ink: '#0a2540', width: 1340, height: 1000 },
  kicker: 'Homeverb 360 for commercial agents',
  title: 'Commercial listings that are priced the way businesses compare them.',
  lead: 'Offices, retail, industrial and more, shown per sq ft with size, use and terms. Businesses find you in the commercial agent search and enquire straight to you.',
  who: 'For commercial and mixed agents. It is the same account as estate agents, with a commercial profile and commercial listings added.',
  signup: '/dashboard/signup',
  login: '/dashboard/login',
  signupLabel: 'Create an agent account',
  goals: [
    { title: 'I want to list commercial space quickly', text: 'Use, size, price or rent and address are all that is required.' },
    { title: 'I want businesses to find my firm', text: 'Appear in the commercial agent search by use, service and area.' },
    { title: 'I want to keep control of what I show', text: 'Service charge, rates and lease terms are optional. Anything left blank shows as Ask the agent.' },
  ],
  features: [
    { title: 'Priced per sq ft', text: 'Rent and sale prices are shown per sq ft as well as in total, so space can be compared on one measure.' },
    { title: 'The fields commercial needs', text: 'Use, size, lease terms, service charge, rateable value, VAT, use class, parking, EPC and, for investments, income and tenancy summary.' },
    { title: 'Only the basics are required', text: 'Add the rest when you are ready. Nothing is estimated for you, and blank figures show as Ask the agent.' },
    { title: 'A commercial agent profile', text: 'Choose the uses and services you handle, such as sales, lettings, rent reviews, valuations, investment and auctions. You can switch it off at any time.' },
    { title: 'Optional RICS membership', text: 'You can show that you are a RICS member. It appears as stated by you.' },
    { title: 'Enquiries straight to you', text: 'Enquiries and viewing requests arrive in your inbox with your phone number shown to the enquirer.' },
  ],
  steps: [
    { title: 'Create an account', text: 'Use your work email.' },
    { title: 'Claim your agency', text: 'Find your agency in the directory, or add it if it is not listed.' },
    { title: 'Turn on commercial', text: 'Choose your uses and services in the commercial agent profile.' },
    { title: 'Add your listings', text: 'Add commercial listings by hand.' },
  ],
  note: 'Estate and letting agents get their first six months free from the day a branch joins. The price after that is in the agent guide, which you can download from the 360 home page.',
  other: { href: '/360', label: 'All Homeverb 360 accounts' },
};

export default function Page() {
  return <ProductPage c={content} />;
}
