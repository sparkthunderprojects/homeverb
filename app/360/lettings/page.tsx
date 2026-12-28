export const runtime = 'edge';
import type { Metadata } from 'next';
import { ProductPage, type ProductContent } from '@/components/pro/product-page';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Homeverb 360 for letting agents | Homeverb',
  description: 'List rentals, answer tenant enquiries and viewing requests, and show your reply time, in one free workspace.',
  alternates: { canonical: `${SITE_URL}/360/lettings` },
};

const content: ProductContent = {
  topBanner: { src: '/360/banner-lettings-wide.webp', bg: '#39a1ff', fit: 'contain', position: 'center' },
  kicker: 'Homeverb 360 for letting agents',
  title: 'Fill your lets faster, and answer every tenant who asks.',
  lead: 'Rentals are shown with their monthly rent, and tenants ask the questions they actually have. Every enquiry and viewing request goes straight to you.',
  who: 'For letting agents and agents who let as well as sell. It is the same account as estate agents.',
  signup: '/dashboard/signup',
  login: '/dashboard/login',
  signupLabel: 'Create an agent account',
  preview: true,
  goals: [
    { title: 'I want more tenants enquiring', text: 'Your rentals appear in Homeverb search with rent per month.' },
    { title: 'I want fewer missed enquiries', text: 'See what has been waiting longest and reply first.' },
    { title: 'I want to look quick', text: 'Your average reply time is shown on your public page.' },
  ],
  features: [
    { title: 'Rentals shown as rentals', text: 'Rent is shown per month, with property details and photos, in the same search as sales.' },
    { title: 'Questions tenants ask', text: 'The enquiry form suggests tenant questions such as pets, deposit and fees, availability, bills and minimum tenancy, so enquiries arrive with the detail you need.' },
    { title: 'Viewing requests', text: 'Viewing requests are collected in their own list, with a count of what is new.' },
    { title: 'One inbox', text: 'Every enquiry is listed with how long it has been waiting.' },
    { title: 'Reply time on your page', text: 'Your average reply time appears on your agency page, so quick replies count in your favour.' },
    { title: 'Feed or by hand', text: 'Connect a BLM property feed and lets, photos and status changes arrive without duplicates, or add them yourself.' },
  ],
  steps: [
    { title: 'Create an account', text: 'Use your work email.' },
    { title: 'Claim your agency', text: 'Find your agency in the directory, or add it if it is not listed.' },
    { title: 'We check it', text: 'Your agency page goes live once it is approved.' },
    { title: 'Add your lets', text: 'Connect a feed or add rentals by hand.' },
  ],
  note: 'Estate and letting agents get their first six months free from the day a branch joins. The price after that is in the agent guide, which you can download from the 360 home page.',
  other: { href: '/360', label: 'All Homeverb 360 accounts' },
};

export default function Page() {
  return <ProductPage c={content} />;
}
