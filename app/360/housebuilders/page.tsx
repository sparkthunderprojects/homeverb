export const runtime = 'edge';
import type { Metadata } from 'next';
import { ProductPage, type ProductContent } from '@/components/pro/product-page';
import { WaitlistForm } from '@/components/pro/waitlist-form';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Homeverb 360 for housebuilders | Homeverb',
  description: 'Housebuilder listings are coming to Homeverb. Join the waiting list to hear when new-homes developments open.',
  alternates: { canonical: `${SITE_URL}/360/housebuilders` },
};

const content: ProductContent = {
  banner: { src: '/360/banner-housebuilders-violet.webp', bg: '#b39bff', ink: '#15100c', from: 'xl', width: 1339, height: 1210 },
  kicker: 'Homeverb 360 for housebuilders',
  title: 'New homes, shown properly. Opening soon.',
  lead: 'We are building a place for developments, plots and sales-office contact. It is not open yet, and we would rather tell you that than guess at dates. Join the list and we will email you when it opens.',
  who: 'For housebuilders and developers.',
  goals: [
    { title: 'I want my developments shown properly', text: 'A page for each development, with its plots, their prices and their status.' },
    { title: 'I want enquiries to reach my sales office', text: 'Enquiries go to the sales office you choose, with your phone number shown.' },
    { title: 'I want to show what is still available', text: 'Mark each plot as available, reserved or sold.' },
  ],
  signup: '#join',
  login: '/dashboard/login',
  signupLabel: 'Join the waiting list',
  featuresTitle: 'What we are planning',
  stepsTitle: 'What happens next',
  features: [
    { title: 'Developments and plots', text: 'A page for each development, with the plots on it, their prices and their status.' },
    { title: 'Sales-office enquiries', text: 'Enquiries go to the sales office you choose, with your phone number shown.' },
    { title: 'Reservation status', text: 'Show whether a plot is available, reserved or sold.' },
    { title: 'Listed alongside every other home', text: 'New homes appear in the same Homeverb search as everything else, with a new-home label.' },
  ],
  steps: [
    { title: 'Join the list', text: 'Tell us who you are and what you build.' },
    { title: 'We get in touch', text: 'We will ask what you need before we build it.' },
    { title: 'You are first to know', text: 'We will email you when housebuilder listings open.' },
  ],
  form: { title: 'Join the waiting list', text: 'No sales call. We will only email you about housebuilder listings.', node: <WaitlistForm /> },
  other: { href: '/360', label: 'All Homeverb 360 accounts' },
};

export default function Page() {
  return <ProductPage c={content} />;
}
