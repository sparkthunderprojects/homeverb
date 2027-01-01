export const runtime = 'edge';
import type { Metadata } from 'next';
import { ProductPage, type ProductContent } from '@/components/pro/product-page';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Homeverb 360 for tradespeople | Homeverb',
  description: 'Join Traderverb and be on the list of tradespeople that letting agents can contact for repairs, maintenance and building work.',
  alternates: { canonical: `${SITE_URL}/360/tradespeople` },
};

const content: ProductContent = {
  banner: { src: '/360/banner-tradespeople-wide.webp', bg: '#fcbc38', ink: '#140c09', width: 1400, height: 983 },
  kicker: 'Homeverb 360 for tradespeople',
  title: 'Be on the list letting agents contact when repairs come in.',
  lead: 'Sign up at Traderverb and choose the contractor profile subscription. You are added to a list of tradespeople that letting agents can contact for repairs, maintenance and building work on the properties they manage.',
  who: 'For plumbers, electricians, builders, decorators and other trades who take work from letting agents. Opens traderverb.co.uk, our separate site for tradespeople.',
  signup: 'https://traderverb.co.uk/join',
  login: 'https://traderverb.co.uk/login',
  signupLabel: 'Join on Traderverb',
  features: [
    { title: 'On the list letting agents look through', text: 'When repairs, maintenance or building work is needed on a property they manage, letting agents can look through the list and contact a tradesperson.' },
    { title: 'Joined through Traderverb', text: 'You sign up on Traderverb and choose the contractor profile subscription. That is what puts you on the list.' },
    { title: 'Agents contact you directly', text: 'Agents choose who to contact and get in touch with you themselves. Homeverb does not assign or hold back jobs.' },
    { title: 'Your trade, in your own words', text: 'Your profile says what you do and where you work. We show what you tell us, and say that it is stated by you.' },
  ],
  steps: [
    { title: 'Create a Traderverb account', text: 'Sign up on traderverb.co.uk.' },
    { title: 'Choose the contractor profile', text: 'Pick the contractor profile subscription.' },
    { title: 'Complete your profile', text: 'Say what you do and where you work.' },
    { title: 'Be on the list', text: 'Letting agents can find you and get in touch.' },
  ],
  note: 'The contractor profile subscription is set up and paid for on Traderverb.',
  noteLink: { href: 'https://traderverb.co.uk/terms', label: 'Traderverb terms' },
  principlesTitle: 'How we treat tradespeople',
  principles: [
    { title: 'Agents contact you directly', text: 'Your contact details are shown to agents. We do not hold enquiries back, auto-assign jobs or sell them on.' },
    { title: 'No rankings from us', text: 'Homeverb does not publish league tables of tradespeople. Anything that is paid for, such as a featured listing, is labelled as paid.' },
    { title: 'You control your profile', text: 'Your wording, your trade, your areas. We show what you tell us, and say when it is stated by you.' },
  ],
  ctaText: 'Create a Traderverb account and choose the contractor profile subscription.',
  other: { href: '/360', label: 'All Homeverb 360 accounts' },
};

export default function Page() {
  return <ProductPage c={content} />;
}
