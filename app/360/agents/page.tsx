export const runtime = 'edge';
import type { Metadata } from 'next';
import { ProductPage, type ProductContent } from '@/components/pro/product-page';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Homeverb 360 for estate agents | Homeverb',
  description: 'Enquiries, viewing requests, offers, valuation requests and reviews in one workspace, with your listings kept up to date from your property software.',
  alternates: { canonical: `${SITE_URL}/360/agents` },
};

const content: ProductContent = {
  banner: { src: '/360/banner-agents-coral.webp', bg: '#ff8a6b', ink: '#1c1033', width: 2400, height: 2230 },
  kicker: 'Homeverb 360 for estate agents',
  title: 'Everything buyers and sellers send you, in one workspace.',
  lead: 'Enquiries, viewing requests, offers and valuation requests arrive in one place, next to your listings and a public page for your agency.',
  who: 'For estate agents. Letting agents and commercial agents have their own pages.',
  goals: [
    { title: 'I want more enquiries on my listings', text: 'List by feed or by hand. Phone and email go straight to you.' },
    { title: 'I want more valuation requests', text: 'Sellers ask your agency for a valuation from your Homeverb page.' },
    { title: 'I want to reply faster', text: 'One inbox shows how long each enquiry has been waiting.' },
  ],
  signup: '/dashboard/signup',
  login: '/dashboard/login',
  signupLabel: 'Create an agent account',
  secondary: { href: '/360/agents/guide', label: 'See everything it does' },
  features: [
    { title: 'One inbox for enquiries', text: 'Every enquiry is listed with how long it has been waiting, so nothing sits unanswered.' },
    { title: 'Viewings and offers', text: 'Viewing requests and offers made through Homeverb are collected in their own lists, with a count of what is new.' },
    { title: 'Valuation requests', text: 'Sellers can ask your agency for a valuation from your Homeverb page. Each request appears in your Valuations list.' },
    { title: 'Reviews', text: 'Reviews of your agency appear on your public page, and you can read them in your workspace.' },
    { title: 'Listings from your own software', text: 'Connect a BLM property feed and your listings, photos, prices and status changes arrive automatically, without duplicates. You can also add and edit listings by hand.' },
    { title: 'Your agency page', text: 'A public page with your homes, reviews and contact buttons. You see how many people viewed it and tapped to call, email or visit your website over the last 30 days.' },
    { title: 'Marketing links', text: 'Ready-made links and an email signature line that send buyers and sellers to your Homeverb pages.' },
    { title: 'Your team', text: 'Add colleagues to your agency profile so the whole branch shows up properly.' },
  ],
  steps: [
    { title: 'Create an account', text: 'Use your work email.' },
    { title: 'Claim your agency', text: 'Find your agency in the directory and claim it, or add it if it is not listed.' },
    { title: 'We check it', text: 'Your agency page goes live once it is approved.' },
    { title: 'Add your listings', text: 'Connect a feed or add homes by hand.' },
  ],
  note: 'Estate and letting agents get their first six months free from the day a branch joins. The price after that is in the agent guide, which you can download from the 360 home page.',
  other: { href: '/360/brokers', label: 'Mortgage brokers' },
};

export default function Page() {
  return <ProductPage c={content} />;
}
