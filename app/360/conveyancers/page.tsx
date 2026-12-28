export const runtime = 'edge';
import type { Metadata } from 'next';
import { ProductPage, type ProductContent } from '@/components/pro/product-page';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Homeverb 360 for conveyancers | Homeverb',
  description: 'Your firm is probably already listed in the Homeverb conveyancer directory. Claim the page and keep your details accurate.',
  alternates: { canonical: `${SITE_URL}/360/conveyancers` },
};

const content: ProductContent = {
  banner: { src: '/360/banner-conveyancers-wide.webp', bg: '#feb000', ink: '#1b1340', width: 1354, height: 1078 },
  kicker: 'Homeverb 360 for conveyancers',
  title: 'Claim your firm\u2019s page and keep it accurate.',
  lead: 'Firms regulated by the SRA are already listed. Claim yours to add your services, the areas you cover and the contact details you want people to use.',
  who: 'For SRA-regulated conveyancing firms and licensed conveyancers.',
  goals: [
    { title: 'I want to claim my firm\u2019s page', text: 'Search the directory and claim it. If your firm is not listed, add it.' },
    { title: 'I want people to use the contact details I choose', text: 'Show the phone number and email you want people to use.' },
    { title: 'I want a fair place, not a paid one', text: 'Homeverb does not rank or recommend conveyancers, and nobody can pay to move up.' },
  ],
  signup: '/conveyancers/join',
  login: '/conveyancers/manage',
  signupLabel: 'Find or add your firm',
  features: [
    { title: 'A page that is already there', text: 'Search the directory for your firm and claim the page. If your firm is not listed, add it.' },
    { title: 'Your services and areas', text: 'Say whether you handle purchases, sales, remortgages or leasehold, and where you work.' },
    { title: 'Contact details you choose', text: 'Show the phone number and email you want people to use.' },
    { title: 'Seen beside homes near you', text: 'Your firm can appear in the next steps panel on sale listings within 15 miles of your office.' },
    { title: 'Claims are checked', text: 'We check a claim before it goes live, so only the firm can edit its page.' },
    { title: 'No ranking, no paid placement', text: 'Homeverb does not rank or recommend conveyancers, and nobody can pay to move up.' },
  ],
  steps: [
    { title: 'Find your firm', text: 'Search the directory by name or postcode.' },
    { title: 'Claim it', text: 'Tell us your role. We check the claim before anything goes live.' },
    { title: 'Complete your profile', text: 'Add your services, areas and contact details.' },
  ],
  note: 'Claiming and editing your firm\u2019s page is free today. We will give at least 30 days\u2019 notice before charging for anything you already use.',
  other: { href: '/360/brokers', label: 'Mortgage brokers' },
};

export default function Page() {
  return <ProductPage c={content} />;
}
